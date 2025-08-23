/**
 * Notifications tRPC Router
 * 
 * Handles push notification subscriptions, sending notifications,
 * and managing notification preferences
 */

import { z } from 'zod';
import { createTRPCRouter, protectedProcedure, adminProcedure } from '@/server/api/trpc';
import { TRPCError } from '@trpc/server';
import webpush from 'web-push';

// Configure web-push with VAPID keys only if they are provided
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    'mailto:admin@suda-edu.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

// Validation schemas
const PushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    auth: z.string(),
    p256dh: z.string()
  })
});

const NotificationPayloadSchema = z.object({
  title: z.string(),
  body: z.string(),
  icon: z.string().optional(),
  badge: z.string().optional(),
  image: z.string().optional(),
  data: z.object({
    url: z.string().optional(),
    type: z.enum(['EXAMINATION', 'CERTIFICATE', 'COURSE', 'SUBSCRIPTION', 'GENERAL']).optional(),
    id: z.string().optional()
  }).optional(),
  tag: z.string().optional(),
  requireInteraction: z.boolean().optional(),
  actions: z.array(z.object({
    action: z.string(),
    title: z.string(),
    icon: z.string().optional()
  })).optional()
});

export const notificationsRouter = createTRPCRouter({
  
  /**
   * Subscribe user to push notifications
   * Saves push subscription details to database
   */
  subscribeToPush: protectedProcedure
    .input(z.object({
      subscription: PushSubscriptionSchema,
      deviceInfo: z.object({
        userAgent: z.string().optional(),
        platform: z.string().optional(),
        language: z.string().optional()
      }).optional()
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Use Supabase MCP to save push subscription
        const { data: existingSubscription } = await ctx.supabase
          .from('push_subscriptions')
          .select('id')
          .eq('user_id', ctx.user.id)
          .eq('endpoint', input.subscription.endpoint)
          .single();

        if (existingSubscription) {
          // Update existing subscription
          const { data: updatedSubscription, error } = await ctx.supabase
            .from('push_subscriptions')
            .update({
              auth_key: input.subscription.keys.auth,
              p256dh_key: input.subscription.keys.p256dh,
              device_info: input.deviceInfo,
              is_active: true,
              updated_at: new Date().toISOString()
            })
            .eq('id', existingSubscription.id)
            .select()
            .single();

          if (error) {
            throw new TRPCError({
              code: 'INTERNAL_SERVER_ERROR',
              message: 'Failed to update push subscription'
            });
          }

          return { subscription: updatedSubscription, isNew: false };
        } else {
          // Create new subscription
          const { data: newSubscription, error } = await ctx.supabase
            .from('push_subscriptions')
            .insert({
              user_id: ctx.user.id,
              endpoint: input.subscription.endpoint,
              auth_key: input.subscription.keys.auth,
              p256dh_key: input.subscription.keys.p256dh,
              device_info: input.deviceInfo,
              is_active: true,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .select()
            .single();

          if (error) {
            throw new TRPCError({
              code: 'INTERNAL_SERVER_ERROR',
              message: 'Failed to create push subscription'
            });
          }

          return { subscription: newSubscription, isNew: true };
        }
      } catch (error) {
        console.error('Push subscription error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to manage push subscription'
        });
      }
    }),

  /**
   * Unsubscribe from push notifications
   */
  unsubscribeFromPush: protectedProcedure
    .input(z.object({
      endpoint: z.string().url()
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const { error } = await ctx.supabase
          .from('push_subscriptions')
          .update({
            is_active: false,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', ctx.user.id)
          .eq('endpoint', input.endpoint);

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to unsubscribe from push notifications'
          });
        }

        return { success: true };
      } catch (error) {
        console.error('Push unsubscribe error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to unsubscribe from push notifications'
        });
      }
    }),

  /**
   * Get user's push subscription status
   */
  getPushSubscriptionStatus: protectedProcedure
    .query(async ({ ctx }) => {
      try {
        const { data: subscriptions } = await ctx.supabase
          .from('push_subscriptions')
          .select('*')
          .eq('user_id', ctx.user.id)
          .eq('is_active', true);

        return {
          isSubscribed: subscriptions && subscriptions.length > 0,
          subscriptions: subscriptions || [],
          count: subscriptions?.length || 0
        };
      } catch (error) {
        console.error('Get push subscription status error:', error);
        return {
          isSubscribed: false,
          subscriptions: [],
          count: 0
        };
      }
    }),

  /**
   * Send push notification to specific user (Admin only)
   */
  sendPushNotification: adminProcedure
    .input(z.object({
      userId: z.string().uuid(),
      payload: NotificationPayloadSchema
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Get user's active push subscriptions
        const { data: subscriptions } = await ctx.supabase
          .from('push_subscriptions')
          .select('*')
          .eq('user_id', input.userId)
          .eq('is_active', true);

        if (!subscriptions || subscriptions.length === 0) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'No active push subscriptions found for user'
          });
        }

        const results = [];

        // Send notification to all user's devices
        for (const subscription of subscriptions) {
          try {
            const pushSubscription = {
              endpoint: subscription.endpoint,
              keys: {
                auth: subscription.auth_key,
                p256dh: subscription.p256dh_key
              }
            };

            const result = await webpush.sendNotification(
              pushSubscription,
              JSON.stringify(input.payload)
            );

            results.push({
              subscriptionId: subscription.id,
              success: true,
              statusCode: result.statusCode
            });

            // Log successful notification
            await ctx.supabase
              .from('notification_logs')
              .insert({
                user_id: input.userId,
                subscription_id: subscription.id,
                payload: input.payload,
                status: 'SENT',
                sent_at: new Date().toISOString()
              });

          } catch (error) {
            console.error('Failed to send push notification:', error);
            
            results.push({
              subscriptionId: subscription.id,
              success: false,
              error: error.message
            });

            // Log failed notification
            await ctx.supabase
              .from('notification_logs')
              .insert({
                user_id: input.userId,
                subscription_id: subscription.id,
                payload: input.payload,
                status: 'FAILED',
                error_message: error.message,
                sent_at: new Date().toISOString()
              });

            // If subscription is invalid, deactivate it
            if (error.statusCode === 410 || error.statusCode === 404) {
              await ctx.supabase
                .from('push_subscriptions')
                .update({
                  is_active: false,
                  updated_at: new Date().toISOString()
                })
                .eq('id', subscription.id);
            }
          }
        }

        return {
          success: results.some(r => r.success),
          results,
          totalSent: results.filter(r => r.success).length,
          totalFailed: results.filter(r => !r.success).length
        };

      } catch (error) {
        console.error('Send push notification error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to send push notification'
        });
      }
    }),

  /**
   * Send bulk push notifications (Admin only)
   */
  sendBulkPushNotifications: adminProcedure
    .input(z.object({
      userIds: z.array(z.string().uuid()),
      payload: NotificationPayloadSchema,
      batchSize: z.number().min(1).max(100).default(50)
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const results = [];
        
        // Process users in batches to avoid overwhelming the system
        for (let i = 0; i < input.userIds.length; i += input.batchSize) {
          const batch = input.userIds.slice(i, i + input.batchSize);
          
          const batchPromises = batch.map(async (userId) => {
            try {
              // Get user's active subscriptions
              const { data: subscriptions } = await ctx.supabase
                .from('push_subscriptions')
                .select('*')
                .eq('user_id', userId)
                .eq('is_active', true);

              if (!subscriptions || subscriptions.length === 0) {
                return { userId, success: false, reason: 'No active subscriptions' };
              }

              let sentCount = 0;
              for (const subscription of subscriptions) {
                try {
                  const pushSubscription = {
                    endpoint: subscription.endpoint,
                    keys: {
                      auth: subscription.auth_key,
                      p256dh: subscription.p256dh_key
                    }
                  };

                  await webpush.sendNotification(
                    pushSubscription,
                    JSON.stringify(input.payload)
                  );

                  sentCount++;
                } catch (error) {
                  console.error(`Failed to send to subscription ${subscription.id}:`, error);
                }
              }

              return { userId, success: sentCount > 0, sentCount };
            } catch (error) {
              console.error(`Failed to process user ${userId}:`, error);
              return { userId, success: false, error: error.message };
            }
          });

          const batchResults = await Promise.allSettled(batchPromises);
          results.push(...batchResults.map(r => r.status === 'fulfilled' ? r.value : null).filter(Boolean));
        }

        return {
          totalUsers: input.userIds.length,
          successfulUsers: results.filter(r => r.success).length,
          failedUsers: results.filter(r => !r.success).length,
          results
        };

      } catch (error) {
        console.error('Send bulk push notifications error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to send bulk push notifications'
        });
      }
    }),

  /**
   * Get notification analytics (Admin only)
   */
  getNotificationAnalytics: adminProcedure
    .input(z.object({
      dateFrom: z.date().optional(),
      dateTo: z.date().optional(),
      type: z.enum(['EXAMINATION', 'CERTIFICATE', 'COURSE', 'SUBSCRIPTION', 'GENERAL']).optional()
    }))
    .query(async ({ ctx, input }) => {
      try {
        let query = ctx.supabase
          .from('notification_logs')
          .select('*');

        if (input.dateFrom) {
          query = query.gte('sent_at', input.dateFrom.toISOString());
        }

        if (input.dateTo) {
          query = query.lte('sent_at', input.dateTo.toISOString());
        }

        if (input.type) {
          query = query.eq('payload->data->>type', input.type);
        }

        const { data: logs } = await query;

        if (!logs) {
          return {
            totalSent: 0,
            totalFailed: 0,
            successRate: 0,
            byType: {},
            byDate: {}
          };
        }

        const totalSent = logs.filter(log => log.status === 'SENT').length;
        const totalFailed = logs.filter(log => log.status === 'FAILED').length;
        const successRate = totalSent + totalFailed > 0 ? (totalSent / (totalSent + totalFailed)) * 100 : 0;

        // Group by type
        const byType = logs.reduce((acc, log) => {
          const type = log.payload?.data?.type || 'GENERAL';
          if (!acc[type]) {
            acc[type] = { sent: 0, failed: 0 };
          }
          if (log.status === 'SENT') {
            acc[type].sent++;
          } else {
            acc[type].failed++;
          }
          return acc;
        }, {});

        // Group by date
        const byDate = logs.reduce((acc, log) => {
          const date = new Date(log.sent_at).toISOString().split('T')[0];
          if (!acc[date]) {
            acc[date] = { sent: 0, failed: 0 };
          }
          if (log.status === 'SENT') {
            acc[date].sent++;
          } else {
            acc[date].failed++;
          }
          return acc;
        }, {});

        return {
          totalSent,
          totalFailed,
          successRate,
          byType,
          byDate
        };

      } catch (error) {
        console.error('Get notification analytics error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get notification analytics'
        });
      }
    })
});