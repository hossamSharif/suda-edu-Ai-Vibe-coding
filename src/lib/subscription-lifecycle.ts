'use server';

import { createClient } from '@supabase/supabase-js';
import { addDays, addMonths, addYears, isAfter, isBefore, subDays } from 'date-fns';
import { sendSubscriptionExpiryWarning, sendSubscriptionExpired, sendSubscriptionRenewed } from '@/lib/email-lifecycle';

// Initialize Supabase client with service role for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export interface SubscriptionLifecycleOptions {
  subscriptionId: string;
  userId: string;
  courseId: string;
  duration?: 'monthly' | 'yearly' | 'lifetime';
  autoRenew?: boolean;
  renewalDate?: Date;
}

export interface ExpiryWarning {
  subscriptionId: string;
  daysUntilExpiry: number;
  warningType: 'early' | 'final';
}

/**
 * Calculate subscription expiry date based on duration
 */
export async function calculateExpiryDate(startDate: Date, duration: string): Promise<Date> {
  switch (duration) {
    case 'monthly':
      return addMonths(startDate, 1);
    case 'yearly':
      return addYears(startDate, 1);
    case 'lifetime':
      return addYears(startDate, 100); // Effectively no expiry
    default:
      return addMonths(startDate, 1); // Default to monthly
  }
}

/**
 * Extend subscription access period
 */
export async function extendSubscription(
  subscriptionId: string,
  extensionPeriod: 'month' | 'year',
  reason?: string
) {
  try {
    // Get current subscription
    const { data: subscription, error: fetchError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('id', subscriptionId)
      .single();

    if (fetchError || !subscription) {
      throw new Error('Subscription not found');
    }

    // Calculate new expiry date
    const currentExpiry = subscription.access_expires_at ? 
      new Date(subscription.access_expires_at) : 
      new Date();
    
    const newExpiry = extensionPeriod === 'year' ? 
      addYears(currentExpiry, 1) : 
      addMonths(currentExpiry, 1);

    // Update subscription
    const { data: updatedSubscription, error: updateError } = await supabase
      .from('subscriptions')
      .update({
        access_expires_at: newExpiry.toISOString(),
        updated_at: new Date().toISOString(),
        admin_notes: reason || `Extended by ${extensionPeriod}`,
      })
      .eq('id', subscriptionId)
      .select('*, user_profiles:user_id (name, email), courses:course_id (title)')
      .single();

    if (updateError) {
      throw updateError;
    }

    // Log extension activity
    await logSubscriptionActivity(subscriptionId, 'extended', {
      extensionPeriod,
      newExpiryDate: newExpiry.toISOString(),
      reason,
    });

    console.log(`Subscription ${subscriptionId} extended until ${newExpiry.toISOString()}`);
    return updatedSubscription;

  } catch (error) {
    console.error('Error extending subscription:', error);
    throw error;
  }
}

/**
 * Cancel subscription
 */
export async function cancelSubscription(
  subscriptionId: string,
  reason: string,
  immediate = false
) {
  try {
    // Get current subscription
    const { data: subscription, error: fetchError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('id', subscriptionId)
      .single();

    if (fetchError || !subscription) {
      throw new Error('Subscription not found');
    }

    const updateData: any = {
      status: 'EXPIRED',
      admin_notes: `Canceled: ${reason}`,
      updated_at: new Date().toISOString(),
    };

    // If immediate cancellation, set expiry to now
    if (immediate) {
      updateData.access_expires_at = new Date().toISOString();
    }

    // Update subscription status
    const { data: updatedSubscription, error: updateError } = await supabase
      .from('subscriptions')
      .update(updateData)
      .eq('id', subscriptionId)
      .select('*, user_profiles:user_id (name, email), courses:course_id (title)')
      .single();

    if (updateError) {
      throw updateError;
    }

    // Log cancellation activity
    await logSubscriptionActivity(subscriptionId, 'canceled', {
      reason,
      immediate,
      canceledAt: new Date().toISOString(),
    });

    console.log(`Subscription ${subscriptionId} canceled. Immediate: ${immediate}`);
    return updatedSubscription;

  } catch (error) {
    console.error('Error canceling subscription:', error);
    throw error;
  }
}

/**
 * Renew subscription
 */
export async function renewSubscription(
  subscriptionId: string,
  duration: 'monthly' | 'yearly' = 'monthly',
  paymentIntentId?: string
) {
  try {
    // Get current subscription
    const { data: subscription, error: fetchError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('id', subscriptionId)
      .single();

    if (fetchError || !subscription) {
      throw new Error('Subscription not found');
    }

    // Calculate new expiry date
    const currentExpiry = subscription.access_expires_at ? 
      new Date(subscription.access_expires_at) : 
      new Date();
    
    const newExpiry = calculateExpiryDate(currentExpiry, duration);

    // Update subscription
    const updateData: any = {
      status: 'ACTIVE',
      access_expires_at: newExpiry.toISOString(),
      updated_at: new Date().toISOString(),
      admin_notes: `Renewed for ${duration}`,
    };

    if (paymentIntentId) {
      updateData.stripe_payment_intent_id = paymentIntentId;
      updateData.payment_status = 'COMPLETED';
    }

    const { data: updatedSubscription, error: updateError } = await supabase
      .from('subscriptions')
      .update(updateData)
      .eq('id', subscriptionId)
      .select('*, user_profiles:user_id (name, email), courses:course_id (title)')
      .single();

    if (updateError) {
      throw updateError;
    }

    // Log renewal activity
    await logSubscriptionActivity(subscriptionId, 'renewed', {
      duration,
      newExpiryDate: newExpiry.toISOString(),
      paymentIntentId,
    });

    // Send renewal confirmation email
    if (updatedSubscription) {
      try {
        await sendSubscriptionRenewed(updatedSubscription);
      } catch (emailError) {
        console.error('Failed to send renewal email:', emailError);
        // Don't throw error for email failure
      }
    }

    console.log(`Subscription ${subscriptionId} renewed until ${newExpiry.toISOString()}`);
    return updatedSubscription;

  } catch (error) {
    console.error('Error renewing subscription:', error);
    throw error;
  }
}

/**
 * Check for expiring subscriptions and send warnings
 */
export async function checkExpiringSubscriptions(): Promise<ExpiryWarning[]> {
  try {
    const now = new Date();
    const earlyWarningDate = addDays(now, 7); // 7 days warning
    const finalWarningDate = addDays(now, 1); // 1 day warning

    // Find subscriptions expiring in 7 days (early warning)
    const { data: earlyExpiring, error: earlyError } = await supabase
      .from('subscriptions')
      .select('*, user_profiles:user_id (name, email), courses:course_id (title)')
      .eq('status', 'ACTIVE')
      .gte('access_expires_at', now.toISOString())
      .lte('access_expires_at', earlyWarningDate.toISOString())
      .is('expiry_warning_sent', false);

    // Find subscriptions expiring in 1 day (final warning)
    const { data: finalExpiring, error: finalError } = await supabase
      .from('subscriptions')
      .select('*, user_profiles:user_id (name, email), courses:course_id (title)')
      .eq('status', 'ACTIVE')
      .gte('access_expires_at', now.toISOString())
      .lte('access_expires_at', finalWarningDate.toISOString())
      .is('final_warning_sent', false);

    const warnings: ExpiryWarning[] = [];

    // Process early warnings
    if (earlyExpiring && !earlyError) {
      for (const subscription of earlyExpiring) {
        try {
          await sendSubscriptionExpiryWarning(subscription, 7);
          
          // Mark warning as sent
          await supabase
            .from('subscriptions')
            .update({ expiry_warning_sent: true })
            .eq('id', subscription.id);

          warnings.push({
            subscriptionId: subscription.id,
            daysUntilExpiry: 7,
            warningType: 'early',
          });

        } catch (error) {
          console.error(`Failed to send early warning for subscription ${subscription.id}:`, error);
        }
      }
    }

    // Process final warnings
    if (finalExpiring && !finalError) {
      for (const subscription of finalExpiring) {
        try {
          await sendSubscriptionExpiryWarning(subscription, 1);
          
          // Mark final warning as sent
          await supabase
            .from('subscriptions')
            .update({ final_warning_sent: true })
            .eq('id', subscription.id);

          warnings.push({
            subscriptionId: subscription.id,
            daysUntilExpiry: 1,
            warningType: 'final',
          });

        } catch (error) {
          console.error(`Failed to send final warning for subscription ${subscription.id}:`, error);
        }
      }
    }

    return warnings;

  } catch (error) {
    console.error('Error checking expiring subscriptions:', error);
    throw error;
  }
}

/**
 * Expire subscriptions that have passed their expiry date
 */
export async function expireSubscriptions(): Promise<string[]> {
  try {
    const now = new Date();

    // Find expired subscriptions that are still active
    const { data: expiredSubscriptions, error: fetchError } = await supabase
      .from('subscriptions')
      .select('*, user_profiles:user_id (name, email), courses:course_id (title)')
      .eq('status', 'ACTIVE')
      .lt('access_expires_at', now.toISOString());

    if (fetchError) {
      throw fetchError;
    }

    const expiredIds: string[] = [];

    if (expiredSubscriptions) {
      for (const subscription of expiredSubscriptions) {
        try {
          // Update subscription status to expired
          const { error: updateError } = await supabase
            .from('subscriptions')
            .update({
              status: 'EXPIRED',
              updated_at: now.toISOString(),
              admin_notes: 'Automatically expired due to date',
            })
            .eq('id', subscription.id);

          if (updateError) {
            console.error(`Failed to expire subscription ${subscription.id}:`, updateError);
            continue;
          }

          // Log expiry activity
          await logSubscriptionActivity(subscription.id, 'expired', {
            expiredAt: now.toISOString(),
            automatic: true,
          });

          // Send expiry notification
          try {
            await sendSubscriptionExpired(subscription);
          } catch (emailError) {
            console.error(`Failed to send expiry email for subscription ${subscription.id}:`, emailError);
          }

          expiredIds.push(subscription.id);
          console.log(`Subscription ${subscription.id} automatically expired`);

        } catch (error) {
          console.error(`Error processing expired subscription ${subscription.id}:`, error);
        }
      }
    }

    return expiredIds;

  } catch (error) {
    console.error('Error expiring subscriptions:', error);
    throw error;
  }
}

/**
 * Get subscription analytics
 */
export async function getSubscriptionAnalytics(dateFrom?: Date, dateTo?: Date) {
  try {
    const fromDate = dateFrom || subDays(new Date(), 30);
    const toDate = dateTo || new Date();

    // Get subscription counts by status
    const { data: statusCounts, error: statusError } = await supabase
      .from('subscriptions')
      .select('status')
      .gte('created_at', fromDate.toISOString())
      .lte('created_at', toDate.toISOString());

    // Get renewal rates
    const { data: renewals, error: renewalError } = await supabase
      .from('subscription_activities')
      .select('*')
      .eq('activity_type', 'renewed')
      .gte('created_at', fromDate.toISOString())
      .lte('created_at', toDate.toISOString());

    // Get cancellation rates
    const { data: cancellations, error: cancellationError } = await supabase
      .from('subscription_activities')
      .select('*')
      .eq('activity_type', 'canceled')
      .gte('created_at', fromDate.toISOString())
      .lte('created_at', toDate.toISOString());

    // Calculate metrics
    const statusBreakdown = statusCounts?.reduce((acc, sub) => {
      acc[sub.status] = (acc[sub.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>) || {};

    const totalSubscriptions = statusCounts?.length || 0;
    const renewalCount = renewals?.length || 0;
    const cancellationCount = cancellations?.length || 0;

    return {
      totalSubscriptions,
      statusBreakdown,
      renewalCount,
      cancellationCount,
      renewalRate: totalSubscriptions > 0 ? (renewalCount / totalSubscriptions) * 100 : 0,
      cancellationRate: totalSubscriptions > 0 ? (cancellationCount / totalSubscriptions) * 100 : 0,
      dateRange: {
        from: fromDate.toISOString(),
        to: toDate.toISOString(),
      },
    };

  } catch (error) {
    console.error('Error getting subscription analytics:', error);
    throw error;
  }
}

/**
 * Log subscription activity for audit trail
 */
async function logSubscriptionActivity(
  subscriptionId: string,
  activityType: 'extended' | 'canceled' | 'renewed' | 'expired',
  details: Record<string, any>
) {
  try {
    await supabase
      .from('subscription_activities')
      .insert({
        subscription_id: subscriptionId,
        activity_type: activityType,
        details,
        created_at: new Date().toISOString(),
      });
  } catch (error) {
    console.error('Error logging subscription activity:', error);
    // Don't throw error for logging failure
  }
}

/**
 * Get subscription activity history
 */
export async function getSubscriptionHistory(subscriptionId: string) {
  try {
    const { data: activities, error } = await supabase
      .from('subscription_activities')
      .select('*')
      .eq('subscription_id', subscriptionId)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return activities || [];

  } catch (error) {
    console.error('Error getting subscription history:', error);
    throw error;
  }
}