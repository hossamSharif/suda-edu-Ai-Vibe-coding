'use client';

import React, { useState, useEffect } from 'react';
import { Bell, BellOff, Settings, Check, X, AlertTriangle, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePushNotifications } from '@/lib/push-notifications';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface PushNotificationManagerProps {
  userId?: string;
  className?: string;
}

/**
 * Push Notification Management Component
 * Handles subscription, unsubscription, and status display
 */
export function PushNotificationManager({ userId, className = '' }: PushNotificationManagerProps) {
  const t = useTranslations('notifications');
  const [isInitialized, setIsInitialized] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<{
    isSubscribed: boolean;
    count: number;
  }>({ isSubscribed: false, count: 0 });
  
  const {
    isSupported,
    permissionStatus,
    subscribe,
    unsubscribe,
    initialize
  } = usePushNotifications(userId);

  // tRPC queries and mutations
  const { data: pushStatus, refetch: refetchStatus } = api.notifications.getPushSubscriptionStatus.useQuery(
    undefined,
    {
      enabled: !!userId,
      refetchOnWindowFocus: false
    }
  );

  const subscribeMutation = api.notifications.subscribeToPush.useMutation({
    onSuccess: () => {
      refetchStatus();
    }
  });

  const unsubscribeMutation = api.notifications.unsubscribeFromPush.useMutation({
    onSuccess: () => {
      refetchStatus();
    }
  });

  // Initialize push notifications on component mount
  useEffect(() => {
    const initializePush = async () => {
      if (isSupported) {
        const initialized = await initialize();
        setIsInitialized(initialized);
      }
    };

    initializePush();
  }, [isSupported, initialize]);

  // Update subscription status from tRPC query
  useEffect(() => {
    if (pushStatus) {
      setSubscriptionStatus({
        isSubscribed: pushStatus.isSubscribed,
        count: pushStatus.count
      });
    }
  }, [pushStatus]);

  // Handle subscription
  const handleSubscribe = async () => {
    if (!userId || !isInitialized) return;

    try {
      const success = await subscribe();
      
      if (success) {
        // Get subscription details and save to backend
        const subscriptionDetails = await navigator.serviceWorker.ready.then(registration =>
          registration.pushManager.getSubscription()
        );

        if (subscriptionDetails) {
          await subscribeMutation.mutateAsync({
            subscription: {
              endpoint: subscriptionDetails.endpoint,
              keys: {
                auth: btoa(String.fromCharCode(...new Uint8Array(subscriptionDetails.getKey('auth')!))),
                p256dh: btoa(String.fromCharCode(...new Uint8Array(subscriptionDetails.getKey('p256dh')!)))
              }
            },
            deviceInfo: {
              userAgent: navigator.userAgent,
              platform: navigator.platform,
              language: navigator.language
            }
          });
        }
      }
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
    }
  };

  // Handle unsubscription
  const handleUnsubscribe = async () => {
    if (!userId) return;

    try {
      const subscription = await navigator.serviceWorker.ready.then(registration =>
        registration.pushManager.getSubscription()
      );

      if (subscription) {
        await unsubscribeMutation.mutateAsync({
          endpoint: subscription.endpoint
        });
        
        await unsubscribe();
      }
    } catch (error) {
      console.error('Failed to unsubscribe from push notifications:', error);
    }
  };

  // Get status color and text
  const getStatusInfo = () => {
    if (!isSupported) {
      return {
        color: 'text-gray-500',
        bgColor: 'bg-gray-50',
        icon: <X className="h-4 w-4" />,
        text: t('notSupported'),
        description: t('notSupportedDescription')
      };
    }

    if (permissionStatus === 'denied') {
      return {
        color: 'text-red-600',
        bgColor: 'bg-red-50',
        icon: <BellOff className="h-4 w-4" />,
        text: t('permissionDenied'),
        description: t('permissionDeniedDescription')
      };
    }

    if (subscriptionStatus.isSubscribed) {
      return {
        color: 'text-green-600',
        bgColor: 'bg-green-50',
        icon: <Bell className="h-4 w-4" />,
        text: t('enabled'),
        description: t('enabledDescription', { count: subscriptionStatus.count })
      };
    }

    return {
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      icon: <BellOff className="h-4 w-4" />,
      text: t('disabled'),
      description: t('disabledDescription')
    };
  };

  const statusInfo = getStatusInfo();

  if (!userId) {
    return (
      <Card className={`p-4 ${className}`}>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gray-100 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-gray-500" />
          </div>
          <div>
            <p className="font-medium text-gray-900">{t('loginRequired')}</p>
            <p className="text-sm text-gray-500">{t('loginRequiredDescription')}</p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className={`p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${statusInfo.bgColor}`}>
            <Smartphone className="h-5 w-5 text-gray-700" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{t('pushNotifications')}</h3>
            <p className="text-sm text-gray-500">{t('pushNotificationsDescription')}</p>
          </div>
        </div>
        
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${statusInfo.bgColor}`}>
          {statusInfo.icon}
          <span className={`text-sm font-medium ${statusInfo.color}`}>
            {statusInfo.text}
          </span>
        </div>
      </div>

      {/* Status Description */}
      <div className="mb-6">
        <p className="text-sm text-gray-600">{statusInfo.description}</p>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        {!subscriptionStatus.isSubscribed ? (
          <Button
            onClick={handleSubscribe}
            disabled={!isSupported || permissionStatus === 'denied' || subscribeMutation.isPending}
            variant="primary"
            className="flex items-center gap-2"
          >
            {subscribeMutation.isPending ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            {subscribeMutation.isPending ? t('enabling') : t('enable')}
          </Button>
        ) : (
          <Button
            onClick={handleUnsubscribe}
            disabled={unsubscribeMutation.isPending}
            variant="outline"
            className="flex items-center gap-2"
          >
            {unsubscribeMutation.isPending ? (
              <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
            ) : (
              <BellOff className="h-4 w-4" />
            )}
            {unsubscribeMutation.isPending ? t('disabling') : t('disable')}
          </Button>
        )}

        {permissionStatus === 'denied' && (
          <Button
            onClick={() => {
              // Guide user to manually enable notifications
              alert(t('manualEnableGuide'));
            }}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Settings className="h-4 w-4" />
            {t('browserSettings')}
          </Button>
        )}
      </div>

      {/* Browser Support Info */}
      {!isSupported && (
        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-medium text-blue-900">{t('browserCompatibility')}</p>
              <p className="text-sm text-blue-700 mt-1">{t('browserCompatibilityDescription')}</p>
              <ul className="text-sm text-blue-600 mt-2 list-disc list-inside">
                <li>Chrome/Edge 50+</li>
                <li>Firefox 44+</li>
                <li>Safari 16+</li>
                <li>Opera 37+</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Permission Guide */}
      {permissionStatus === 'default' && (
        <div className="mt-4 p-4 bg-yellow-50 rounded-lg">
          <div className="flex items-start gap-3">
            <Bell className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div>
              <p className="font-medium text-yellow-900">{t('permissionRequired')}</p>
              <p className="text-sm text-yellow-700 mt-1">{t('permissionRequiredDescription')}</p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

/**
 * Compact Push Notification Toggle for Settings
 */
interface PushNotificationToggleProps {
  userId?: string;
  className?: string;
}

export function PushNotificationToggle({ userId, className = '' }: PushNotificationToggleProps) {
  const t = useTranslations('notifications');
  const [isSubscribed, setIsSubscribed] = useState(false);
  
  const {
    isSupported,
    permissionStatus,
    subscribe,
    unsubscribe
  } = usePushNotifications(userId);

  const { data: pushStatus } = api.notifications.getPushSubscriptionStatus.useQuery(
    undefined,
    { enabled: !!userId }
  );

  useEffect(() => {
    if (pushStatus) {
      setIsSubscribed(pushStatus.isSubscribed);
    }
  }, [pushStatus]);

  const handleToggle = async () => {
    if (!userId || !isSupported) return;

    try {
      if (isSubscribed) {
        await unsubscribe();
        setIsSubscribed(false);
      } else {
        const success = await subscribe();
        if (success) {
          setIsSubscribed(true);
        }
      }
    } catch (error) {
      console.error('Failed to toggle push notifications:', error);
    }
  };

  if (!isSupported || !userId) {
    return null;
  }

  return (
    <div className={`flex items-center justify-between ${className}`}>
      <div className="flex items-center gap-3">
        <Bell className="h-5 w-5 text-gray-500" />
        <div>
          <p className="font-medium text-gray-900">{t('pushNotifications')}</p>
          <p className="text-sm text-gray-500">{t('receiveNotifications')}</p>
        </div>
      </div>
      
      <button
        onClick={handleToggle}
        disabled={permissionStatus === 'denied'}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          isSubscribed ? 'bg-blue-600' : 'bg-gray-200'
        } ${permissionStatus === 'denied' ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            isSubscribed ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}