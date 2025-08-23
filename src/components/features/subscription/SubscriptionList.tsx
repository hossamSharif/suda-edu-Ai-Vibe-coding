'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { SubscriptionStatusTracker } from './SubscriptionStatusTracker';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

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

interface SubscriptionListProps {
  subscriptions: Subscription[];
  locale: string;
  onRetrySubscription?: (subscriptionId: string) => void;
  onViewCourse?: (courseId: string) => void;
  isLoading?: boolean;
}

type FilterStatus = 'all' | 'pending' | 'active' | 'rejected' | 'expired';

export function SubscriptionList({
  subscriptions,
  locale,
  onRetrySubscription,
  onViewCourse,
  isLoading = false,
}: SubscriptionListProps) {
  const t = useTranslations();
  const [filter, setFilter] = useState<FilterStatus>('all');

  const filterOptions = [
    { value: 'all' as FilterStatus, label: t('subscription.allSubscriptions'), count: subscriptions.length },
    { value: 'pending' as FilterStatus, label: t('subscription.pending'), count: subscriptions.filter(s => s.status === 'pending' || s.status === 'under_review').length },
    { value: 'active' as FilterStatus, label: t('subscription.active'), count: subscriptions.filter(s => s.status === 'active' || s.status === 'approved').length },
    { value: 'rejected' as FilterStatus, label: t('subscription.rejected'), count: subscriptions.filter(s => s.status === 'rejected').length },
    { value: 'expired' as FilterStatus, label: t('subscription.expired'), count: subscriptions.filter(s => s.status === 'expired').length },
  ];

  const filteredSubscriptions = subscriptions.filter(subscription => {
    switch (filter) {
      case 'pending':
        return subscription.status === 'pending' || subscription.status === 'under_review';
      case 'active':
        return subscription.status === 'active' || subscription.status === 'approved';
      case 'rejected':
        return subscription.status === 'rejected';
      case 'expired':
        return subscription.status === 'expired';
      default:
        return true;
    }
  });

  const getStatusStats = () => {
    const stats = {
      total: subscriptions.length,
      pending: subscriptions.filter(s => s.status === 'pending' || s.status === 'under_review').length,
      active: subscriptions.filter(s => s.status === 'active' || s.status === 'approved').length,
      rejected: subscriptions.filter(s => s.status === 'rejected').length,
    };
    return stats;
  };

  const stats = getStatusStats();

  if (isLoading) {
    return (
      <div className="space-y-4">
        {/* Loading skeleton */}
        {[...Array(3)].map((_, index) => (
          <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="animate-pulse">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="h-6 bg-gray-200 rounded w-48 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                </div>
                <div className="h-6 bg-gray-200 rounded w-20"></div>
              </div>
              <div className="h-4 bg-gray-200 rounded w-full mb-4"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (subscriptions.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Icon name="book-open" className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          {t('subscription.noSubscriptions')}
        </h3>
        <p className="text-gray-600 mb-6">
          {t('subscription.noSubscriptionsDescription')}
        </p>
        <Button
          onClick={() => window.location.href = `/${locale}/courses`}
        >
          {t('subscription.browseCourses')}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
          <div className="text-sm text-gray-600">{t('subscription.totalSubscriptions')}</div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
          <div className="text-sm text-gray-600">{t('subscription.pendingReview')}</div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="text-2xl font-bold text-green-600">{stats.active}</div>
          <div className="text-sm text-gray-600">{t('subscription.activeSubscriptions')}</div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
          <div className="text-sm text-gray-600">{t('subscription.rejectedRequests')}</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-lg border border-gray-200 p-1">
        <nav className="flex space-x-1" aria-label="Tabs">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setFilter(option.value)}
              className={cn(
                'flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors',
                filter === option.value
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              )}
            >
              <span>{option.label}</span>
              {option.count > 0 && (
                <span className={cn(
                  'ml-2 px-2 py-1 text-xs rounded-full',
                  filter === option.value
                    ? 'bg-blue-200 text-blue-800'
                    : 'bg-gray-200 text-gray-600'
                )}>
                  {option.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Subscription List */}
      {filteredSubscriptions.length === 0 ? (
        <div className="text-center py-8">
          <Icon name="filter" className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t('subscription.noSubscriptionsInFilter')}
          </h3>
          <p className="text-gray-600">
            {t('subscription.noSubscriptionsInFilterDescription')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSubscriptions.map((subscription) => (
            <SubscriptionStatusTracker
              key={subscription.id}
              subscription={subscription}
              locale={locale}
              onRetry={() => onRetrySubscription?.(subscription.id)}
              onViewCourse={() => onViewCourse?.(subscription.courseId)}
              userId="mock-user-id" // TODO: Replace with real user ID from auth context
              enableRealtime={true}
            />
          ))}
        </div>
      )}

      {/* Summary Info */}
      {filteredSubscriptions.length > 0 && (
        <div className="text-center text-sm text-gray-600">
          {t('subscription.showingSubscriptions', {
            showing: filteredSubscriptions.length,
            total: subscriptions.length
          })}
        </div>
      )}
    </div>
  );
}