'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { useSubscriptionStatus } from '@/hooks/useRealtime';

interface Subscription {
  id: string;
  courseId: string;
  courseName: string;
  courseOrganization: string;
  subscriptionType: 'free' | 'paid' | 'offline_payment';
  paymentMethod: 'stripe' | 'bank_transfer' | 'cash' | 'free';
  paymentStatus: 'pending' | 'completed' | 'failed' | 'refunded';
  status: 'pending' | 'under_review' | 'approved' | 'rejected' | 'active' | 'expired';
  amount?: number;
  currency?: string;
  paymentProof?: string[];
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
  expiresAt?: Date;
}

interface SubscriptionStatusTrackerProps {
  subscription: Subscription;
  onRetry?: () => void;
  onViewCourse?: () => void;
  locale: string;
  userId?: string; // For real-time updates
  enableRealtime?: boolean; // Option to enable/disable real-time
}

export function SubscriptionStatusTracker({
  subscription,
  onRetry,
  onViewCourse,
  locale,
  userId,
  enableRealtime = true,
}: SubscriptionStatusTrackerProps) {
  const t = useTranslations();
  
  // Local state for subscription data (updated by real-time)
  const [currentSubscription, setCurrentSubscription] = useState(subscription);
  const [realtimeIndicator, setRealtimeIndicator] = useState<'connected' | 'disconnected' | 'updating' | null>(null);

  // Real-time subscription status updates
  const { 
    subscription: realtimeSubscription, 
    isConnected, 
    error 
  } = useSubscriptionStatus(
    enableRealtime && userId ? subscription.id : '', 
    userId || ''
  );

  // Update local subscription data when real-time updates come in
  useEffect(() => {
    if (realtimeSubscription) {
      setRealtimeIndicator('updating');
      setCurrentSubscription(prev => ({
        ...prev,
        ...realtimeSubscription,
        // Convert dates if they come as strings
        createdAt: new Date(realtimeSubscription.createdAt as any),
        updatedAt: new Date(realtimeSubscription.updatedAt as any),
        approvedAt: realtimeSubscription.approvedAt ? new Date(realtimeSubscription.approvedAt as any) : undefined,
        rejectedAt: (realtimeSubscription as any).rejectedAt ? new Date((realtimeSubscription as any).rejectedAt) : undefined,
        expiresAt: (realtimeSubscription as any).expiresAt ? new Date((realtimeSubscription as any).expiresAt) : undefined,
      }));
      
      // Show update indicator briefly
      setTimeout(() => setRealtimeIndicator(null), 2000);
    }
  }, [realtimeSubscription]);

  // Update real-time indicator based on connection status
  useEffect(() => {
    if (enableRealtime && userId) {
      setRealtimeIndicator(isConnected ? 'connected' : 'disconnected');
    }
  }, [isConnected, enableRealtime, userId]);

  const formatPrice = (amount: number, currency: string) => {
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const getStatusConfig = (status: Subscription['status']) => {
    switch (status) {
      case 'pending':
        return {
          color: 'yellow',
          icon: 'clock',
          title: t('subscription.pending'),
          description: t('subscription.pendingDescription'),
        };
      case 'under_review':
        return {
          color: 'blue',
          icon: 'search',
          title: t('subscription.underReview'),
          description: t('subscription.underReviewDescription'),
        };
      case 'approved':
        return {
          color: 'green',
          icon: 'check-circle',
          title: t('subscription.approved'),
          description: t('subscription.approvedDescription'),
        };
      case 'rejected':
        return {
          color: 'red',
          icon: 'x-circle',
          title: t('subscription.rejected'),
          description: t('subscription.rejectedDescription'),
        };
      case 'active':
        return {
          color: 'green',
          icon: 'check-circle',
          title: t('subscription.active'),
          description: t('subscription.activeDescription'),
        };
      case 'expired':
        return {
          color: 'gray',
          icon: 'calendar-x',
          title: t('subscription.expired'),
          description: t('subscription.expiredDescription'),
        };
      default:
        return {
          color: 'gray',
          icon: 'help-circle',
          title: t('subscription.unknown'),
          description: t('subscription.unknownDescription'),
        };
    }
  };

  const getPaymentStatusConfig = (paymentStatus: Subscription['paymentStatus']) => {
    switch (paymentStatus) {
      case 'pending':
        return { color: 'yellow', icon: 'clock', title: t('payment.pending') };
      case 'completed':
        return { color: 'green', icon: 'check-circle', title: t('payment.completed') };
      case 'failed':
        return { color: 'red', icon: 'x-circle', title: t('payment.failed') };
      case 'refunded':
        return { color: 'blue', icon: 'arrow-left', title: t('payment.refunded') };
      default:
        return { color: 'gray', icon: 'help-circle', title: t('payment.unknown') };
    }
  };

  const getStepStatus = (stepIndex: number) => {
    const steps = ['pending', 'under_review', 'approved', 'active'];
    const currentStepIndex = steps.indexOf(currentSubscription.status);
    
    if (currentSubscription.status === 'rejected') {
      return stepIndex <= 1 ? 'completed' : 'rejected';
    }
    
    if (stepIndex < currentStepIndex) return 'completed';
    if (stepIndex === currentStepIndex) return 'current';
    return 'upcoming';
  };

  const statusConfig = getStatusConfig(currentSubscription.status);
  const paymentConfig = getPaymentStatusConfig(currentSubscription.paymentStatus);

  const steps = [
    {
      title: t('subscription.submitted'),
      description: t('subscription.submittedDescription'),
      icon: 'upload',
    },
    {
      title: t('subscription.reviewing'),
      description: t('subscription.reviewingDescription'),
      icon: 'search',
    },
    {
      title: t('subscription.approved'),
      description: t('subscription.approvalDescription'),
      icon: 'check-circle',
    },
    {
      title: t('subscription.active'),
      description: t('subscription.accessGranted'),
      icon: 'play',
    },
  ];

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-semibold text-gray-900">
              {currentSubscription.courseName}
            </h3>
            {/* Real-time connection indicator */}
            {enableRealtime && userId && (
              <div className={cn(
                'w-3 h-3 rounded-full transition-colors',
                {
                  'bg-green-500': realtimeIndicator === 'connected',
                  'bg-red-500': realtimeIndicator === 'disconnected',
                  'bg-blue-500 animate-pulse': realtimeIndicator === 'updating',
                }
              )} 
              title={
                realtimeIndicator === 'connected' ? t('subscription.realtimeConnected') :
                realtimeIndicator === 'disconnected' ? t('subscription.realtimeDisconnected') :
                realtimeIndicator === 'updating' ? t('subscription.realtimeUpdating') :
                undefined
              } />
            )}
          </div>
          <p className="text-sm text-gray-600">
            {currentSubscription.courseOrganization}
          </p>
          {error && enableRealtime && (
            <p className="text-xs text-red-600 mt-1">
              {t('subscription.realtimeError')}
            </p>
          )}
        </div>
        <div className={cn(
          'flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium transition-colors',
          {
            'bg-yellow-100 text-yellow-800': statusConfig.color === 'yellow',
            'bg-blue-100 text-blue-800': statusConfig.color === 'blue',
            'bg-green-100 text-green-800': statusConfig.color === 'green',
            'bg-red-100 text-red-800': statusConfig.color === 'red',
            'bg-gray-100 text-gray-800': statusConfig.color === 'gray',
          }
        )}>
          <Icon 
            name={statusConfig.icon} 
            className="w-4 h-4" 
          />
          {statusConfig.title}
          {realtimeIndicator === 'updating' && (
            <Icon name="refresh-cw" className="w-3 h-3 animate-spin ml-1" />
          )}
        </div>
      </div>

      {/* Status Description */}
      <div className="mb-6">
        <p className="text-gray-700">{statusConfig.description}</p>
      </div>

      {/* Progress Steps */}
      {currentSubscription.subscriptionType !== 'free' && currentSubscription.status !== 'rejected' && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-4">
            {t('subscription.progressSteps')}
          </h4>
          <div className="relative">
            {steps.map((step, index) => {
              const stepStatus = getStepStatus(index);
              return (
                <div key={index} className="relative flex items-start pb-4">
                  {index < steps.length - 1 && (
                    <div 
                      className={cn(
                        'absolute left-4 top-8 w-0.5 h-8',
                        stepStatus === 'completed' ? 'bg-green-500' : 'bg-gray-300'
                      )}
                    />
                  )}
                  <div className={cn(
                    'flex items-center justify-center w-8 h-8 rounded-full border-2 bg-white relative z-10',
                    {
                      'border-green-500 bg-green-500': stepStatus === 'completed',
                      'border-blue-500 bg-blue-500': stepStatus === 'current',
                      'border-gray-300': stepStatus === 'upcoming',
                      'border-red-500 bg-red-500': stepStatus === 'rejected',
                    }
                  )}>
                    <Icon 
                      name={
                        stepStatus === 'completed' ? 'check' :
                        stepStatus === 'rejected' ? 'x' :
                        step.icon
                      }
                      className={cn(
                        'w-4 h-4',
                        stepStatus === 'completed' || stepStatus === 'rejected' ? 'text-white' :
                        stepStatus === 'current' ? 'text-white' :
                        'text-gray-400'
                      )}
                    />
                  </div>
                  <div className="ml-4">
                    <h5 className={cn(
                      'text-sm font-medium',
                      stepStatus === 'completed' || stepStatus === 'current' ? 'text-gray-900' : 'text-gray-500'
                    )}>
                      {step.title}
                    </h5>
                    <p className="text-xs text-gray-600 mt-1">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Payment Information */}
      {currentSubscription.subscriptionType !== 'free' && (
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-3">
            {t('subscription.paymentInformation')}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className="text-xs text-gray-600">{t('subscription.amount')}</span>
              <p className="text-sm font-medium text-gray-900">
                {currentSubscription.amount && currentSubscription.currency 
                  ? formatPrice(currentSubscription.amount, currentSubscription.currency)
                  : t('subscription.free')
                }
              </p>
            </div>
            <div>
              <span className="text-xs text-gray-600">{t('subscription.paymentMethod')}</span>
              <p className="text-sm font-medium text-gray-900">
                {t(`subscription.${currentSubscription.paymentMethod}`)}
              </p>
            </div>
            <div>
              <span className="text-xs text-gray-600">{t('subscription.paymentStatus')}</span>
              <div className="flex items-center gap-2">
                <Icon 
                  name={paymentConfig.icon} 
                  className={cn(
                    'w-4 h-4',
                    {
                      'text-yellow-600': paymentConfig.color === 'yellow',
                      'text-green-600': paymentConfig.color === 'green',
                      'text-red-600': paymentConfig.color === 'red',
                      'text-blue-600': paymentConfig.color === 'blue',
                      'text-gray-600': paymentConfig.color === 'gray',
                    }
                  )}
                />
                <span className="text-sm font-medium text-gray-900">
                  {paymentConfig.title}
                </span>
              </div>
            </div>
            <div>
              <span className="text-xs text-gray-600">{t('subscription.requestDate')}</span>
              <p className="text-sm font-medium text-gray-900">
                {formatDate(currentSubscription.createdAt)}
              </p>
            </div>
          </div>

          {/* Payment Proof */}
          {currentSubscription.paymentProof && currentSubscription.paymentProof.length > 0 && (
            <div className="mt-4">
              <span className="text-xs text-gray-600">{t('subscription.paymentProof')}</span>
              <div className="flex flex-wrap gap-2 mt-2">
                {currentSubscription.paymentProof.map((url, index) => (
                  <button
                    key={index}
                    onClick={() => window.open(url, '_blank')}
                    className="text-blue-600 hover:text-blue-800 text-sm underline"
                  >
                    {t('subscription.viewProof')} {index + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Admin Notes */}
      {currentSubscription.adminNotes && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h4 className="text-sm font-medium text-blue-900 mb-2">
            {t('subscription.adminNotes')}
          </h4>
          <p className="text-sm text-blue-800">
            {currentSubscription.adminNotes}
          </p>
        </div>
      )}

      {/* Timeline Information */}
      <div className="border-t border-gray-200 pt-4 mb-6">
        <h4 className="text-sm font-medium text-gray-900 mb-3">
          {t('subscription.timeline')}
        </h4>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">{t('subscription.requestSubmitted')}</span>
            <span className="text-gray-900">{formatDate(currentSubscription.createdAt)}</span>
          </div>
          {currentSubscription.approvedAt && (
            <div className="flex justify-between">
              <span className="text-gray-600">{t('subscription.approvalDate')}</span>
              <span className="text-gray-900">{formatDate(currentSubscription.approvedAt)}</span>
            </div>
          )}
          {currentSubscription.rejectedAt && (
            <div className="flex justify-between">
              <span className="text-gray-600">{t('subscription.rejectionDate')}</span>
              <span className="text-gray-900">{formatDate(currentSubscription.rejectedAt)}</span>
            </div>
          )}
          {currentSubscription.expiresAt && (
            <div className="flex justify-between">
              <span className="text-gray-600">{t('subscription.expirationDate')}</span>
              <span className="text-gray-900">{formatDate(currentSubscription.expiresAt)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        {currentSubscription.status === 'active' && onViewCourse && (
          <Button
            onClick={onViewCourse}
            className="flex-1"
          >
            <Icon name="play" className="w-4 h-4 mr-2" />
            {t('subscription.viewCourse')}
          </Button>
        )}
        
        {currentSubscription.status === 'rejected' && onRetry && (
          <Button
            onClick={onRetry}
            variant="outline"
            className="flex-1"
          >
            <Icon name="refresh-cw" className="w-4 h-4 mr-2" />
            {t('subscription.retrySubscription')}
          </Button>
        )}

        {(currentSubscription.status === 'pending' || currentSubscription.status === 'under_review') && (
          <div className="flex-1 text-center py-2">
            <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
              <Icon name="clock" className="w-4 h-4" />
              {currentSubscription.paymentMethod === 'bank_transfer' || currentSubscription.paymentMethod === 'cash'
                ? t('subscription.offlineReviewTimeline')
                : t('subscription.regularReviewTimeline')
              }
            </div>
          </div>
        )}
      </div>
    </div>
  );
}