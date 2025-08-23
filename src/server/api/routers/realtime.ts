import { z } from 'zod';
import { createTRPCRouter, protectedProcedure, adminProcedure } from '@/server/api/trpc';
import { TRPCError } from '@trpc/server';
import { observable } from '@trpc/server/observable';
import type { RealtimeChannel } from '@supabase/supabase-js';

/**
 * Real-time subscriptions router using Supabase Realtime
 * Handles live updates for examination auto-save, evaluation status, and admin notifications
 */
export const realtimeRouter = createTRPCRouter({
  /**
   * Subscribe to examination answer updates for auto-save functionality
   * Students can track their answers being saved in real-time
   */
  subscribeToAnswerUpdates: protectedProcedure
    .input(z.object({
      submissionId: z.string().uuid(),
    }))
    .subscription(({ input, ctx }) => {
      return observable<{
        id: string;
        questionId: string;
        answerText?: string;
        selectedOptions?: string[];
        lastAutoSaveAt: Date;
        isDraft: boolean;
      }>((emit) => {
        // Verify that the user owns this submission
        const verifyOwnership = async () => {
          const { data: submission } = await ctx.supabase
            .from('examination_submissions')
            .select('user_id')
            .eq('id', input.submissionId)
            .single();

          if (!submission || submission.user_id !== ctx.user.id) {
            emit.error(new TRPCError({
              code: 'FORBIDDEN',
              message: 'You can only subscribe to your own submissions',
            }));
            return;
          }

          // Create channel for this submission
          const channel = ctx.supabase.channel(`answers:${input.submissionId}`)
            .on(
              'postgres_changes',
              {
                event: '*',
                schema: 'public',
                table: 'answers',
                filter: `submission_id=eq.${input.submissionId}`,
              },
              (payload) => {
                if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
                  emit.next({
                    id: payload.new.id,
                    questionId: payload.new.question_id,
                    answerText: payload.new.answer_text,
                    selectedOptions: payload.new.selected_options,
                    lastAutoSaveAt: new Date(payload.new.last_auto_save_at || payload.new.updated_at),
                    isDraft: payload.new.is_draft,
                  });
                }
              }
            )
            .subscribe();

          return channel;
        };

        let channel: RealtimeChannel | undefined;

        verifyOwnership()
          .then((ch) => {
            channel = ch;
          })
          .catch((error) => {
            emit.error(error);
          });

        // Cleanup subscription when client disconnects
        return () => {
          if (channel) {
            ctx.supabase.removeChannel(channel);
          }
        };
      });
    }),

  /**
   * Subscribe to evaluation status updates
   * Students can track when their submission moves through evaluation states
   */
  subscribeToEvaluationStatus: protectedProcedure
    .input(z.object({
      submissionId: z.string().uuid(),
    }))
    .subscription(({ input, ctx }) => {
      return observable<{
        id: string;
        status: 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
        evaluatedBy?: string;
        evaluatedAt?: Date;
        totalPoints?: number;
        obtainedPoints?: number;
        percentage?: number;
        passed?: boolean;
        overallFeedback?: string;
        updatedAt: Date;
      }>((emit) => {
        // Verify that the user owns this submission
        const verifyOwnership = async () => {
          const { data: submission } = await ctx.supabase
            .from('examination_submissions')
            .select('user_id')
            .eq('id', input.submissionId)
            .single();

          if (!submission || submission.user_id !== ctx.user.id) {
            emit.error(new TRPCError({
              code: 'FORBIDDEN',
              message: 'You can only subscribe to your own submissions',
            }));
            return;
          }

          // Create channel for this submission's status updates
          const channel = ctx.supabase.channel(`submission:${input.submissionId}`)
            .on(
              'postgres_changes',
              {
                event: 'UPDATE',
                schema: 'public',
                table: 'examination_submissions',
                filter: `id=eq.${input.submissionId}`,
              },
              (payload) => {
                emit.next({
                  id: payload.new.id,
                  status: payload.new.status,
                  evaluatedBy: payload.new.evaluated_by,
                  evaluatedAt: payload.new.evaluated_at ? new Date(payload.new.evaluated_at) : undefined,
                  totalPoints: payload.new.total_points,
                  obtainedPoints: payload.new.obtained_points,
                  percentage: payload.new.percentage,
                  passed: payload.new.passed,
                  overallFeedback: payload.new.overall_feedback,
                  updatedAt: new Date(payload.new.updated_at),
                });
              }
            )
            .subscribe();

          return channel;
        };

        let channel: RealtimeChannel | undefined;

        verifyOwnership()
          .then((ch) => {
            channel = ch;
          })
          .catch((error) => {
            emit.error(error);
          });

        return () => {
          if (channel) {
            ctx.supabase.removeChannel(channel);
          }
        };
      });
    }),

  /**
   * Subscribe to evaluation queue updates (Admin only)
   * Admins can see real-time updates to the evaluation queue
   */
  subscribeToEvaluationQueue: adminProcedure
    .subscription(({ ctx }) => {
      return observable<{
        queueLength: number;
        pendingSubmissions: number;
        inProgressSubmissions: number;
        newSubmissionIds: string[];
        prioritySubmissions: number;
      }>((emit) => {
        // Function to get current queue stats
        const getQueueStats = async () => {
          const { data: submissions } = await ctx.supabase
            .from('examination_submissions')
            .select('id, status, evaluation_priority')
            .in('status', ['SUBMITTED', 'UNDER_EVALUATION']);

          if (submissions) {
            const pendingSubmissions = submissions.filter(s => s.status === 'SUBMITTED').length;
            const inProgressSubmissions = submissions.filter(s => s.status === 'UNDER_EVALUATION').length;
            const prioritySubmissions = submissions.filter(s => s.evaluation_priority > 0).length;

            return {
              queueLength: submissions.length,
              pendingSubmissions,
              inProgressSubmissions,
              prioritySubmissions,
            };
          }

          return {
            queueLength: 0,
            pendingSubmissions: 0,
            inProgressSubmissions: 0,
            prioritySubmissions: 0,
          };
        };

        // Send initial queue state
        getQueueStats().then((stats) => {
          emit.next({
            ...stats,
            newSubmissionIds: [],
          });
        });

        // Subscribe to changes in examination_submissions table
        const channel = ctx.supabase.channel('evaluation-queue')
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'examination_submissions',
            },
            async (payload) => {
              // Recalculate queue stats after any change
              const stats = await getQueueStats();
              
              // Track new submissions
              const newSubmissionIds = [];
              if (payload.eventType === 'INSERT' && payload.new.status === 'SUBMITTED') {
                newSubmissionIds.push(payload.new.id);
              }

              emit.next({
                ...stats,
                newSubmissionIds,
              });
            }
          )
          .subscribe();

        return () => {
          ctx.supabase.removeChannel(channel);
        };
      });
    }),

  /**
   * Subscribe to user subscription status updates
   * Users can track their subscription approval status in real-time
   */
  subscribeToSubscriptionStatus: protectedProcedure
    .input(z.object({
      subscriptionId: z.string().uuid(),
    }))
    .subscription(({ input, ctx }) => {
      return observable<{
        id: string;
        status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'ACTIVE' | 'EXPIRED';
        paymentStatus: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
        adminNotes?: string;
        approvedAt?: Date;
        approvedBy?: string;
        updatedAt: Date;
      }>((emit) => {
        // Verify that the user owns this subscription
        const verifyOwnership = async () => {
          const { data: subscription } = await ctx.supabase
            .from('subscriptions')
            .select('user_id')
            .eq('id', input.subscriptionId)
            .single();

          if (!subscription || subscription.user_id !== ctx.user.id) {
            emit.error(new TRPCError({
              code: 'FORBIDDEN',
              message: 'You can only subscribe to your own subscription updates',
            }));
            return;
          }

          // Create channel for this subscription's updates
          const channel = ctx.supabase.channel(`subscription:${input.subscriptionId}`)
            .on(
              'postgres_changes',
              {
                event: 'UPDATE',
                schema: 'public',
                table: 'subscriptions',
                filter: `id=eq.${input.subscriptionId}`,
              },
              (payload) => {
                emit.next({
                  id: payload.new.id,
                  status: payload.new.status,
                  paymentStatus: payload.new.payment_status,
                  adminNotes: payload.new.admin_notes,
                  approvedAt: payload.new.approved_at ? new Date(payload.new.approved_at) : undefined,
                  approvedBy: payload.new.approved_by,
                  updatedAt: new Date(payload.new.updated_at),
                });
              }
            )
            .subscribe();

          return channel;
        };

        let channel: RealtimeChannel | undefined;

        verifyOwnership()
          .then((ch) => {
            channel = ch;
          })
          .catch((error) => {
            emit.error(error);
          });

        return () => {
          if (channel) {
            ctx.supabase.removeChannel(channel);
          }
        };
      });
    }),

  /**
   * Subscribe to course enrollment notifications (Admin only)
   * Admins can see real-time enrollment and subscription requests
   */
  subscribeToEnrollmentNotifications: adminProcedure
    .subscription(({ ctx }) => {
      return observable<{
        type: 'NEW_SUBSCRIPTION' | 'PAYMENT_UPLOAD' | 'STATUS_CHANGE';
        subscriptionId: string;
        userId: string;
        courseId: string;
        courseName: string;
        userName: string;
        paymentMethod: string;
        status: string;
        timestamp: Date;
      }>((emit) => {
        // Subscribe to changes in subscriptions table
        const channel = ctx.supabase.channel('enrollment-notifications')
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'subscriptions',
            },
            async (payload) => {
              // Fetch related data for the notification
              const { data: subscription } = await ctx.supabase
                .from('subscriptions')
                .select(`
                  id,
                  user_id,
                  course_id,
                  payment_method,
                  status,
                  courses!inner(title),
                  users!inner(name)
                `)
                .eq('id', payload.new.id)
                .single();

              if (subscription) {
                let notificationType: 'NEW_SUBSCRIPTION' | 'PAYMENT_UPLOAD' | 'STATUS_CHANGE';
                
                if (payload.eventType === 'INSERT') {
                  notificationType = 'NEW_SUBSCRIPTION';
                } else if (payload.old.payment_proof !== payload.new.payment_proof && payload.new.payment_proof) {
                  notificationType = 'PAYMENT_UPLOAD';
                } else {
                  notificationType = 'STATUS_CHANGE';
                }

                emit.next({
                  type: notificationType,
                  subscriptionId: subscription.id,
                  userId: subscription.user_id,
                  courseId: subscription.course_id,
                  courseName: (subscription.courses as any).title,
                  userName: (subscription.users as any).name,
                  paymentMethod: subscription.payment_method,
                  status: subscription.status,
                  timestamp: new Date(),
                });
              }
            }
          )
          .subscribe();

        return () => {
          ctx.supabase.removeChannel(channel);
        };
      });
    }),
});