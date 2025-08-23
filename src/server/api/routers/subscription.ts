import { createTRPCRouter, protectedProcedure, adminProcedure } from '@/server/api/trpc';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { createPaymentIntent, createStripeCustomer } from '@/lib/stripe';
import { PushNotificationHelpers } from '@/lib/push-notification-helpers';

const subscriptionStatusEnum = z.enum(['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'ACTIVE', 'EXPIRED']);
const paymentMethodEnum = z.enum(['STRIPE', 'BANK_TRANSFER', 'CASH', 'FREE']);
const paymentStatusEnum = z.enum(['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED']);

export const subscriptionRouter = createTRPCRouter({
  // Create new subscription (enrollment)
  createSubscription: protectedProcedure
    .input(z.object({
      courseId: z.string().uuid(),
      paymentMethod: paymentMethodEnum,
      paymentProof: z.string().url().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // First, check if user already has a subscription to this course
        const { data: existingSubscription, error: checkError } = await ctx.supabase
          .from('subscriptions')
          .select('id, status')
          .eq('user_id', ctx.user.id)
          .eq('course_id', input.courseId)
          .single();

        if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows found
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to check existing subscription',
          });
        }

        if (existingSubscription) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'You already have a subscription to this course',
          });
        }

        // Get course details to determine pricing
        const { data: course, error: courseError } = await ctx.supabase
          .from('courses')
          .select('subscription_type, price, currency')
          .eq('id', input.courseId)
          .single();

        if (courseError || !course) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Course not found',
          });
        }

        // Determine subscription status based on course type and payment method
        let status: typeof subscriptionStatusEnum._type = 'PENDING';
        let paymentStatus: typeof paymentStatusEnum._type = 'PENDING';

        if (course.subscription_type === 'FREE') {
          status = 'ACTIVE';
          paymentStatus = 'COMPLETED';
        } else if (input.paymentMethod === 'STRIPE') {
          // For Stripe, we'll handle this in a separate webhook
          status = 'PENDING';
          paymentStatus = 'PENDING';
        } else {
          // For offline payments, require admin review
          status = 'UNDER_REVIEW';
          paymentStatus = 'PENDING';
        }

        // Create subscription record
        const { data: subscription, error: subscriptionError } = await ctx.supabase
          .from('subscriptions')
          .insert({
            user_id: ctx.user.id,
            course_id: input.courseId,
            subscription_type: course.subscription_type,
            payment_method: input.paymentMethod,
            payment_status: paymentStatus,
            payment_proof: input.paymentProof,
            amount: course.price,
            currency: course.currency || 'SAR',
            status,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select(`
            *,
            courses:course_id (
              id,
              title,
              title_translations,
              thumbnail,
              subscription_type,
              price,
              currency
            )
          `)
          .single();

        if (subscriptionError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to create subscription',
          });
        }

        // For Stripe payments, create payment intent
        let stripePaymentIntent = null;
        if (input.paymentMethod === 'STRIPE' && course.subscription_type === 'PAID') {
          try {
            // Get user profile for customer creation
            const { data: userProfile, error: userError } = await ctx.supabase
              .from('user_profiles')
              .select('name, email')
              .eq('id', ctx.user.id)
              .single();

            if (userError || !userProfile) {
              throw new TRPCError({
                code: 'NOT_FOUND',
                message: 'User profile not found',
              });
            }

            stripePaymentIntent = await createPaymentIntent({
              amount: course.price || 0,
              currency: course.currency || 'SAR',
              courseId: input.courseId,
              userId: ctx.user.id,
              metadata: {
                subscriptionId: subscription.id,
                userEmail: userProfile.email,
                userName: userProfile.name,
              },
            });

            // Update subscription with Stripe payment intent ID
            await ctx.supabase
              .from('subscriptions')
              .update({
                stripe_payment_intent_id: stripePaymentIntent.id,
                updated_at: new Date().toISOString(),
              })
              .eq('id', subscription.id);

          } catch (stripeError) {
            console.error('Stripe payment intent creation failed:', stripeError);
            // Delete the subscription if Stripe fails
            await ctx.supabase
              .from('subscriptions')
              .delete()
              .eq('id', subscription.id);
            
            throw new TRPCError({
              code: 'INTERNAL_SERVER_ERROR',
              message: 'Failed to create payment intent',
            });
          }
        }

        return {
          subscription,
          stripePaymentIntent,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create subscription',
        });
      }
    }),

  // Get user's subscriptions
  getMySubscriptions: protectedProcedure
    .input(z.object({
      status: subscriptionStatusEnum.optional(),
    }))
    .query(async ({ ctx, input }) => {
      try {
        let query = ctx.supabase
          .from('subscriptions')
          .select(`
            *,
            courses:course_id (
              id,
              title,
              title_translations,
              description,
              description_translations,
              thumbnail,
              subscription_type,
              price,
              currency,
              level,
              estimated_duration,
              organizations:organization_id (
                name,
                name_translations,
                logo
              )
            )
          `)
          .eq('user_id', ctx.user.id);

        if (input.status) {
          query = query.eq('status', input.status);
        }

        const { data: subscriptions, error } = await query.order('created_at', { ascending: false });

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to fetch subscriptions',
          });
        }

        return subscriptions || [];
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch subscriptions',
        });
      }
    }),

  // Upload payment proof for offline payments
  uploadPaymentProof: protectedProcedure
    .input(z.object({
      subscriptionId: z.string().uuid(),
      fileUrl: z.string().url(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Verify subscription belongs to user
        const { data: subscription, error: checkError } = await ctx.supabase
          .from('subscriptions')
          .select('id, status, payment_method')
          .eq('id', input.subscriptionId)
          .eq('user_id', ctx.user.id)
          .single();

        if (checkError || !subscription) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Subscription not found',
          });
        }

        if (subscription.status !== 'PENDING' && subscription.status !== 'REJECTED') {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Cannot upload proof for this subscription status',
          });
        }

        // Update subscription with payment proof
        const { data: updatedSubscription, error: updateError } = await ctx.supabase
          .from('subscriptions')
          .update({
            payment_proof: input.fileUrl,
            status: 'UNDER_REVIEW',
            updated_at: new Date().toISOString(),
          })
          .eq('id', input.subscriptionId)
          .select()
          .single();

        if (updateError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to update subscription',
          });
        }

        return updatedSubscription;
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to upload payment proof',
        });
      }
    }),

  // Get subscription status
  getSubscriptionStatus: protectedProcedure
    .input(z.object({
      subscriptionId: z.string().uuid(),
    }))
    .query(async ({ ctx, input }) => {
      try {
        const { data: subscription, error } = await ctx.supabase
          .from('subscriptions')
          .select(`
            *,
            courses:course_id (
              id,
              title,
              title_translations,
              thumbnail
            )
          `)
          .eq('id', input.subscriptionId)
          .eq('user_id', ctx.user.id)
          .single();

        if (error || !subscription) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Subscription not found',
          });
        }

        const canAccess = subscription.status === 'ACTIVE';

        return {
          subscription,
          course: subscription.courses,
          canAccess,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch subscription status',
        });
      }
    }),

  // Admin: Get pending subscriptions for review
  getPendingSubscriptions: adminProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).optional().default(20),
      offset: z.number().min(0).optional().default(0),
    }))
    .query(async ({ ctx, input }) => {
      try {
        const { data: subscriptions, error } = await ctx.supabase
          .from('subscriptions')
          .select(`
            *,
            users:user_id (
              id,
              name,
              email
            ),
            courses:course_id (
              id,
              title,
              title_translations,
              price,
              currency,
              organizations:organization_id (
                name,
                name_translations
              )
            )
          `)
          .in('status', ['UNDER_REVIEW', 'PENDING'])
          .order('created_at', { ascending: true })
          .range(input.offset, input.offset + input.limit - 1);

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to fetch pending subscriptions',
          });
        }

        // Get total count
        const { count, error: countError } = await ctx.supabase
          .from('subscriptions')
          .select('*', { count: 'exact', head: true })
          .in('status', ['UNDER_REVIEW', 'PENDING']);

        if (countError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to count subscriptions',
          });
        }

        return {
          subscriptions: subscriptions || [],
          total: count || 0,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch pending subscriptions',
        });
      }
    }),

  // Admin: Approve or reject subscription
  approveSubscription: adminProcedure
    .input(z.object({
      id: z.string().uuid(),
      approved: z.boolean(),
      adminNotes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const status = input.approved ? 'ACTIVE' : 'REJECTED';
        const paymentStatus = input.approved ? 'COMPLETED' : 'FAILED';

        const { data: updatedSubscription, error } = await ctx.supabase
          .from('subscriptions')
          .update({
            status,
            payment_status: paymentStatus,
            admin_notes: input.adminNotes,
            approved_at: input.approved ? new Date().toISOString() : null,
            approved_by: input.approved ? ctx.user.id : null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', input.id)
          .select(`
            *,
            users:user_id (
              name,
              email
            ),
            courses:course_id (
              title,
              title_translations
            )
          `)
          .single();

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to update subscription',
          });
        }

        // Send push notification for approved subscriptions (non-blocking)
        if (input.approved && updatedSubscription.users && updatedSubscription.courses) {
          PushNotificationHelpers.notifySubscriptionApproved(ctx, {
            userId: updatedSubscription.user_id,
            userEmail: updatedSubscription.users.email,
            userName: updatedSubscription.users.name || 'الطالب',
            courseName: updatedSubscription.courses.title,
            courseId: updatedSubscription.course_id,
            subscriptionId: updatedSubscription.id,
            paymentMethod: updatedSubscription.payment_method
          }).catch(error => {
            console.error('Failed to send subscription approved push notification:', error);
          });
        }

        return updatedSubscription;
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to approve subscription',
        });
      }
    }),

  // Admin: Get subscription analytics
  getSubscriptionAnalytics: adminProcedure
    .input(z.object({
      dateFrom: z.date().optional(),
      dateTo: z.date().optional(),
      courseId: z.string().uuid().optional(),
    }))
    .query(async ({ ctx, input }) => {
      try {
        // Build base query
        let query = ctx.supabase
          .from('subscriptions')
          .select('*');

        if (input.dateFrom) {
          query = query.gte('created_at', input.dateFrom.toISOString());
        }

        if (input.dateTo) {
          query = query.lte('created_at', input.dateTo.toISOString());
        }

        if (input.courseId) {
          query = query.eq('course_id', input.courseId);
        }

        const { data: subscriptions, error } = await query;

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to fetch subscription data',
          });
        }

        // Calculate analytics
        const totalRevenue = subscriptions?.reduce((sum, sub) => {
          return sum + (sub.payment_status === 'COMPLETED' ? (sub.amount || 0) : 0);
        }, 0) || 0;

        const subscriptionCounts = subscriptions?.reduce((counts: Record<string, number>, sub) => {
          counts[sub.status] = (counts[sub.status] || 0) + 1;
          return counts;
        }, {}) || {};

        // Calculate conversion rate (active/total)
        const totalSubscriptions = subscriptions?.length || 0;
        const activeSubscriptions = subscriptionCounts['ACTIVE'] || 0;
        const conversionRate = totalSubscriptions > 0 ? (activeSubscriptions / totalSubscriptions) * 100 : 0;

        return {
          totalRevenue,
          subscriptionCounts,
          conversionRate: Math.round(conversionRate * 100) / 100, // Round to 2 decimal places
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch subscription analytics',
        });
      }
    }),

  // Confirm Stripe payment
  confirmStripePayment: protectedProcedure
    .input(z.object({
      paymentIntentId: z.string(),
      subscriptionId: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Verify subscription belongs to user
        const { data: subscription, error: subError } = await ctx.supabase
          .from('subscriptions')
          .select('*')
          .eq('id', input.subscriptionId)
          .eq('user_id', ctx.user.id)
          .eq('stripe_payment_intent_id', input.paymentIntentId)
          .single();

        if (subError || !subscription) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Subscription not found',
          });
        }

        // Retrieve payment intent from Stripe to verify status
        const { retrievePaymentIntent } = await import('@/lib/stripe');
        const paymentIntent = await retrievePaymentIntent(input.paymentIntentId);

        if (paymentIntent.status === 'succeeded') {
          // Update subscription status to active
          const { data: updatedSubscription, error: updateError } = await ctx.supabase
            .from('subscriptions')
            .update({
              status: 'ACTIVE',
              payment_status: 'COMPLETED',
              approved_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', input.subscriptionId)
            .select()
            .single();

          if (updateError) {
            throw new TRPCError({
              code: 'INTERNAL_SERVER_ERROR',
              message: 'Failed to update subscription status',
            });
          }

          return {
            success: true,
            subscription: updatedSubscription,
            paymentIntent,
          };
        } else {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Payment not completed. Status: ${paymentIntent.status}`,
          });
        }
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to confirm payment',
        });
      }
    }),

  // Create Stripe customer for user
  createStripeCustomer: protectedProcedure
    .mutation(async ({ ctx }) => {
      try {
        // Check if user already has a Stripe customer ID
        const { data: userProfile, error: userError } = await ctx.supabase
          .from('user_profiles')
          .select('stripe_customer_id, name, email')
          .eq('id', ctx.user.id)
          .single();

        if (userError || !userProfile) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'User profile not found',
          });
        }

        if (userProfile.stripe_customer_id) {
          return {
            customerId: userProfile.stripe_customer_id,
            isNew: false,
          };
        }

        // Create new Stripe customer
        const customer = await createStripeCustomer({
          email: userProfile.email,
          name: userProfile.name,
          userId: ctx.user.id,
        });

        // Save customer ID to user profile
        await ctx.supabase
          .from('user_profiles')
          .update({
            stripe_customer_id: customer.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', ctx.user.id);

        return {
          customerId: customer.id,
          isNew: true,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create Stripe customer',
        });
      }
    }),

  // Get payment intent status
  getPaymentIntentStatus: protectedProcedure
    .input(z.object({
      paymentIntentId: z.string(),
    }))
    .query(async ({ ctx, input }) => {
      try {
        // Verify the payment intent belongs to this user
        const { data: subscription, error: subError } = await ctx.supabase
          .from('subscriptions')
          .select('id, status, payment_status')
          .eq('user_id', ctx.user.id)
          .eq('stripe_payment_intent_id', input.paymentIntentId)
          .single();

        if (subError || !subscription) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Payment intent not found',
          });
        }

        const { retrievePaymentIntent } = await import('@/lib/stripe');
        const paymentIntent = await retrievePaymentIntent(input.paymentIntentId);

        return {
          subscriptionId: subscription.id,
          subscriptionStatus: subscription.status,
          paymentStatus: subscription.payment_status,
          stripeStatus: paymentIntent.status,
          amount: paymentIntent.amount,
          currency: paymentIntent.currency,
          clientSecret: paymentIntent.client_secret,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get payment intent status',
        });
      }
    }),
});