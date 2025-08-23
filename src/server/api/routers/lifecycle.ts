import { z } from 'zod';
import { createTRPCRouter, protectedProcedure, adminProcedure } from '@/server/api/trpc';
import { TRPCError } from '@trpc/server';
import {
  extendSubscription,
  cancelSubscription,
  renewSubscription,
  checkExpiringSubscriptions,
  expireSubscriptions,
  getSubscriptionAnalytics,
  getSubscriptionHistory,
  calculateExpiryDate,
} from '@/lib/subscription-lifecycle';

export const lifecycleRouter = createTRPCRouter({
  // Extend subscription access (Admin only)
  extendSubscription: adminProcedure
    .input(z.object({
      subscriptionId: z.string(),
      extensionPeriod: z.enum(['month', 'year']),
      reason: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      try {
        return await extendSubscription(
          input.subscriptionId,
          input.extensionPeriod,
          input.reason
        );
      } catch (error) {
        console.error('Error extending subscription:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في تمديد الاشتراك',
        });
      }
    }),

  // Cancel subscription (Admin or User)
  cancelSubscription: protectedProcedure
    .input(z.object({
      subscriptionId: z.string(),
      reason: z.string(),
      immediate: z.boolean().default(false),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // Check if user owns the subscription or is admin
        const { data: subscription } = await ctx.supabase
          .from('subscriptions')
          .select('user_id')
          .eq('id', input.subscriptionId)
          .single();

        if (!subscription) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'الاشتراك غير موجود',
          });
        }

        const isOwner = subscription.user_id === ctx.user.id;
        const isAdmin = ctx.userProfile.role === 'ADMIN';

        if (!isOwner && !isAdmin) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'غير مصرح لك بإلغاء هذا الاشتراك',
          });
        }

        return await cancelSubscription(
          input.subscriptionId,
          input.reason,
          input.immediate
        );
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Error canceling subscription:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في إلغاء الاشتراك',
        });
      }
    }),

  // Renew subscription (Admin only)
  renewSubscription: adminProcedure
    .input(z.object({
      subscriptionId: z.string(),
      duration: z.enum(['monthly', 'yearly']).default('monthly'),
      paymentIntentId: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      try {
        return await renewSubscription(
          input.subscriptionId,
          input.duration,
          input.paymentIntentId
        );
      } catch (error) {
        console.error('Error renewing subscription:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في تجديد الاشتراك',
        });
      }
    }),

  // Check for expiring subscriptions (Admin only)
  checkExpiringSubscriptions: adminProcedure
    .query(async () => {
      try {
        return await checkExpiringSubscriptions();
      } catch (error) {
        console.error('Error checking expiring subscriptions:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في فحص الاشتراكات المنتهية الصلاحية',
        });
      }
    }),

  // Expire subscriptions manually (Admin only)
  expireSubscriptions: adminProcedure
    .mutation(async () => {
      try {
        const expiredIds = await expireSubscriptions();
        return {
          success: true,
          expiredCount: expiredIds.length,
          expiredIds,
        };
      } catch (error) {
        console.error('Error expiring subscriptions:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في إنهاء الاشتراكات',
        });
      }
    }),

  // Get subscription analytics (Admin only)
  getSubscriptionAnalytics: adminProcedure
    .input(z.object({
      dateFrom: z.date().optional(),
      dateTo: z.date().optional(),
    }))
    .query(async ({ input }) => {
      try {
        return await getSubscriptionAnalytics(input.dateFrom, input.dateTo);
      } catch (error) {
        console.error('Error getting subscription analytics:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في الحصول على إحصائيات الاشتراكات',
        });
      }
    }),

  // Get subscription history (Admin or Owner)
  getSubscriptionHistory: protectedProcedure
    .input(z.object({
      subscriptionId: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      try {
        // Check if user owns the subscription or is admin
        const { data: subscription } = await ctx.supabase
          .from('subscriptions')
          .select('user_id')
          .eq('id', input.subscriptionId)
          .single();

        if (!subscription) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'الاشتراك غير موجود',
          });
        }

        const isOwner = subscription.user_id === ctx.user.id;
        const isAdmin = ctx.userProfile.role === 'ADMIN';

        if (!isOwner && !isAdmin) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'غير مصرح لك بعرض تاريخ هذا الاشتراك',
          });
        }

        return await getSubscriptionHistory(input.subscriptionId);
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Error getting subscription history:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في الحصول على تاريخ الاشتراك',
        });
      }
    }),

  // Get user's subscriptions with lifecycle info
  getMySubscriptionsWithLifecycle: protectedProcedure
    .query(async ({ ctx }) => {
      try {
        const { data: subscriptions, error } = await ctx.supabase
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
          .eq('user_id', ctx.user.id)
          .in('status', ['ACTIVE', 'EXPIRED'])
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        // Add lifecycle information
        const now = new Date();
        const subscriptionsWithLifecycle = (subscriptions || []).map(sub => {
          const expiryDate = sub.access_expires_at ? new Date(sub.access_expires_at) : null;
          const isExpired = expiryDate ? isBefore(expiryDate, now) : false;
          const daysUntilExpiry = expiryDate ? Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;

          return {
            ...sub,
            isExpired,
            daysUntilExpiry,
            canRenew: isExpired || (daysUntilExpiry && daysUntilExpiry <= 30),
            expiryStatus: isExpired ? 'expired' : 
              (daysUntilExpiry && daysUntilExpiry <= 7) ? 'expiring-soon' :
              (daysUntilExpiry && daysUntilExpiry <= 30) ? 'expiring' : 'active'
          };
        });

        return subscriptionsWithLifecycle;

      } catch (error) {
        console.error('Error getting user subscriptions with lifecycle:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في الحصول على الاشتراكات',
        });
      }
    }),

  // Calculate expiry date preview
  calculateExpiryDate: protectedProcedure
    .input(z.object({
      duration: z.string(),
      startDate: z.date().optional(),
    }))
    .query(({ input }) => {
      const startDate = input.startDate || new Date();
      const expiryDate = calculateExpiryDate(startDate, input.duration);
      
      return {
        startDate: startDate.toISOString(),
        expiryDate: expiryDate.toISOString(),
        duration: input.duration,
      };
    }),

  // Request subscription renewal (User)
  requestRenewal: protectedProcedure
    .input(z.object({
      subscriptionId: z.string(),
      duration: z.enum(['monthly', 'yearly']).default('monthly'),
      paymentMethod: z.enum(['stripe', 'bank_transfer', 'cash']).default('stripe'),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // Check if user owns the subscription
        const { data: subscription } = await ctx.supabase
          .from('subscriptions')
          .select('*, courses:course_id (price, currency)')
          .eq('id', input.subscriptionId)
          .eq('user_id', ctx.user.id)
          .single();

        if (!subscription) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'الاشتراك غير موجود أو غير مملوك لك',
          });
        }

        // Create renewal request/new subscription
        const renewalData = {
          user_id: ctx.user.id,
          course_id: subscription.course_id,
          subscription_type: 'PAID',
          payment_method: input.paymentMethod.toUpperCase(),
          amount: subscription.courses.price,
          currency: subscription.courses.currency || 'SAR',
          status: 'PENDING',
          admin_notes: `Renewal request for subscription ${subscription.id} (${input.duration})`,
        };

        const { data: renewalSubscription, error: createError } = await ctx.supabase
          .from('subscriptions')
          .insert(renewalData)
          .select()
          .single();

        if (createError) {
          throw createError;
        }

        return {
          success: true,
          renewalSubscription,
          message: 'تم إرسال طلب التجديد بنجاح',
        };

      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Error requesting renewal:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في طلب تجديد الاشتراك',
        });
      }
    }),
});

// Helper function for date calculations (imported from date-fns)
function isBefore(date: Date, dateToCompare: Date): boolean {
  return date.getTime() < dateToCompare.getTime();
}