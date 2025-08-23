/**
 * Web Push Notifications Service
 * 
 * Provides push notification functionality for the educational platform:
 * - Examination status updates
 * - Certificate notifications
 * - Course announcements
 * - Subscription approvals
 */

interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  image?: string;
  data?: {
    url?: string;
    type?: 'EXAMINATION' | 'CERTIFICATE' | 'COURSE' | 'SUBSCRIPTION' | 'GENERAL';
    id?: string;
  };
  tag?: string;
  requireInteraction?: boolean;
  actions?: Array<{
    action: string;
    title: string;
    icon?: string;
  }>;
}

interface PushSubscriptionData {
  endpoint: string;
  keys: {
    auth: string;
    p256dh: string;
  };
}

/**
 * Client-side push notification manager
 * Handles subscription management and notification display
 */
export class PushNotificationService {
  private static instance: PushNotificationService;
  private registration: ServiceWorkerRegistration | null = null;
  private subscription: PushSubscription | null = null;
  
  public static getInstance(): PushNotificationService {
    if (!PushNotificationService.instance) {
      PushNotificationService.instance = new PushNotificationService();
    }
    return PushNotificationService.instance;
  }

  /**
   * Initialize push notifications
   * Register service worker and check for existing subscription
   */
  async initialize(): Promise<boolean> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.log('Push notifications are not supported');
      return false;
    }

    try {
      // Register service worker
      this.registration = await navigator.serviceWorker.register('/sw.js');
      console.log('✅ Service worker registered successfully');

      // Check for existing subscription
      this.subscription = await this.registration.pushManager.getSubscription();
      
      if (this.subscription) {
        console.log('✅ Found existing push subscription');
      }

      return true;
    } catch (error) {
      console.error('❌ Failed to initialize push notifications:', error);
      return false;
    }
  }

  /**
   * Request notification permission from user
   */
  async requestPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications');
      return 'denied';
    }

    const permission = await Notification.requestPermission();
    console.log('📱 Notification permission:', permission);
    
    return permission;
  }

  /**
   * Check if push notifications are supported and enabled
   */
  isSupported(): boolean {
    return typeof window !== 'undefined' && 
           'serviceWorker' in navigator && 
           'PushManager' in window &&
           'Notification' in window;
  }

  /**
   * Check current notification permission status
   */
  getPermissionStatus(): NotificationPermission {
    if (!('Notification' in window)) return 'denied';
    return Notification.permission;
  }

  /**
   * Subscribe user to push notifications
   */
  async subscribe(userId: string): Promise<PushSubscriptionData | null> {
    if (!this.registration) {
      console.error('Service worker not registered');
      return null;
    }

    const permission = await this.requestPermission();
    if (permission !== 'granted') {
      console.log('Push notifications permission denied');
      return null;
    }

    try {
      // Create push subscription
      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || 'DEFAULT_VAPID_KEY'
        )
      });

      this.subscription = subscription;

      // Convert subscription to our format
      const subscriptionData: PushSubscriptionData = {
        endpoint: subscription.endpoint,
        keys: {
          auth: this.arrayBufferToBase64(subscription.getKey('auth')!),
          p256dh: this.arrayBufferToBase64(subscription.getKey('p256dh')!)
        }
      };

      console.log('✅ Push subscription created:', subscriptionData);

      // Save subscription to backend (will be implemented in tRPC)
      await this.savePushSubscription(userId, subscriptionData);

      return subscriptionData;
    } catch (error) {
      console.error('❌ Failed to subscribe to push notifications:', error);
      return null;
    }
  }

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribe(userId: string): Promise<boolean> {
    if (!this.subscription) {
      console.log('No active push subscription found');
      return true;
    }

    try {
      await this.subscription.unsubscribe();
      this.subscription = null;

      // Remove subscription from backend
      await this.removePushSubscription(userId);

      console.log('✅ Successfully unsubscribed from push notifications');
      return true;
    } catch (error) {
      console.error('❌ Failed to unsubscribe from push notifications:', error);
      return false;
    }
  }

  /**
   * Get current subscription status
   */
  async getSubscriptionStatus(): Promise<{
    isSubscribed: boolean;
    subscription: PushSubscriptionData | null;
  }> {
    if (!this.registration) {
      return { isSubscribed: false, subscription: null };
    }

    try {
      const subscription = await this.registration.pushManager.getSubscription();
      
      if (subscription) {
        const subscriptionData: PushSubscriptionData = {
          endpoint: subscription.endpoint,
          keys: {
            auth: this.arrayBufferToBase64(subscription.getKey('auth')!),
            p256dh: this.arrayBufferToBase64(subscription.getKey('p256dh')!)
          }
        };

        return { isSubscribed: true, subscription: subscriptionData };
      }

      return { isSubscribed: false, subscription: null };
    } catch (error) {
      console.error('❌ Failed to get subscription status:', error);
      return { isSubscribed: false, subscription: null };
    }
  }

  /**
   * Show local notification (fallback for when push is not available)
   */
  showLocalNotification(payload: PushNotificationPayload): void {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      console.log('Cannot show local notification - permission not granted');
      return;
    }

    const notification = new Notification(payload.title, {
      body: payload.body,
      icon: payload.icon || '/icons/icon-192x192.png',
      badge: payload.badge || '/icons/badge-72x72.png',
      image: payload.image,
      tag: payload.tag,
      requireInteraction: payload.requireInteraction || false,
      data: payload.data
    });

    // Handle notification click
    notification.onclick = (event) => {
      event.preventDefault();
      const data = (event.target as any)?.data;
      
      if (data?.url) {
        window.open(data.url, '_blank');
      }
      
      notification.close();
    };

    // Auto-close after 8 seconds
    setTimeout(() => {
      notification.close();
    }, 8000);
  }

  /**
   * Helper method to convert URL-safe base64 to Uint8Array
   */
  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  /**
   * Helper method to convert ArrayBuffer to base64
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  /**
   * Save push subscription to backend (placeholder)
   */
  private async savePushSubscription(userId: string, subscription: PushSubscriptionData): Promise<void> {
    // This will be implemented with tRPC call
    console.log('💾 Saving push subscription for user:', userId, subscription);
    
    // TODO: Implement tRPC call to save subscription
    // await api.notifications.savePushSubscription.mutate({ userId, subscription });
  }

  /**
   * Remove push subscription from backend (placeholder)
   */
  private async removePushSubscription(userId: string): Promise<void> {
    // This will be implemented with tRPC call
    console.log('🗑️ Removing push subscription for user:', userId);
    
    // TODO: Implement tRPC call to remove subscription
    // await api.notifications.removePushSubscription.mutate({ userId });
  }
}

/**
 * Notification templates for different types of events
 */
export const NotificationTemplates = {
  /**
   * Examination submitted - awaiting evaluation
   */
  examinationSubmitted: (examTitle: string, courseName: string): PushNotificationPayload => ({
    title: 'تم تسليم الامتحان بنجاح ✅',
    body: `تم تسليم امتحان "${examTitle}" في دورة "${courseName}". سيتم تقييمه من قبل المدرس قريباً.`,
    icon: '/icons/exam-submitted.png',
    tag: 'exam-submitted',
    data: {
      type: 'EXAMINATION',
      url: '/dashboard/examinations'
    },
    actions: [
      {
        action: 'view-status',
        title: 'عرض الحالة'
      }
    ]
  }),

  /**
   * Examination under evaluation
   */
  examinationUnderEvaluation: (examTitle: string): PushNotificationPayload => ({
    title: 'بدأ تقييم امتحانك 📝',
    body: `جاري تقييم امتحان "${examTitle}" من قبل المدرس. ستصلك النتيجة قريباً.`,
    icon: '/icons/exam-evaluating.png',
    tag: 'exam-evaluating',
    requireInteraction: true,
    data: {
      type: 'EXAMINATION',
      url: '/dashboard/examinations'
    }
  }),

  /**
   * Examination evaluation completed
   */
  examinationComplete: (examTitle: string, passed: boolean, score?: number): PushNotificationPayload => ({
    title: passed ? 'تهانينا! نجحت في الامتحان 🎉' : 'تم الانتهاء من التقييم 📊',
    body: score 
      ? `امتحان "${examTitle}" - النتيجة: ${score}%. ${passed ? 'مبروك!' : 'يمكنك إعادة المحاولة.'}`
      : `تم الانتهاء من تقييم امتحان "${examTitle}". ${passed ? 'مبروك على النجاح!' : 'يرجى مراجعة التفاصيل.'}`,
    icon: passed ? '/icons/exam-passed.png' : '/icons/exam-failed.png',
    tag: 'exam-complete',
    requireInteraction: true,
    data: {
      type: 'EXAMINATION',
      url: '/dashboard/examinations'
    },
    actions: [
      {
        action: 'view-results',
        title: 'عرض النتائج'
      },
      ...(passed ? [{
        action: 'view-certificate',
        title: 'عرض الشهادة'
      }] : [])
    ]
  }),

  /**
   * Certificate generated and ready
   */
  certificateReady: (courseName: string, certificateId: string): PushNotificationPayload => ({
    title: 'شهادتك جاهزة! 🏆',
    body: `تم إنشاء شهادة دورة "${courseName}" بنجاح. يمكنك الآن تنزيلها ومشاركتها.`,
    icon: '/icons/certificate-ready.png',
    image: `/api/certificates/${certificateId}/preview`,
    tag: 'certificate-ready',
    requireInteraction: true,
    data: {
      type: 'CERTIFICATE',
      id: certificateId,
      url: `/dashboard/certificates/${certificateId}`
    },
    actions: [
      {
        action: 'download',
        title: 'تحميل الشهادة'
      },
      {
        action: 'share',
        title: 'مشاركة'
      }
    ]
  }),

  /**
   * Subscription approved
   */
  subscriptionApproved: (courseName: string): PushNotificationPayload => ({
    title: 'تم قبول اشتراكك! 🎓',
    body: `تمت الموافقة على اشتراكك في دورة "${courseName}". يمكنك الآن البدء في التعلم.`,
    icon: '/icons/subscription-approved.png',
    tag: 'subscription-approved',
    requireInteraction: true,
    data: {
      type: 'SUBSCRIPTION',
      url: '/dashboard/courses'
    },
    actions: [
      {
        action: 'start-course',
        title: 'ابدأ الدورة'
      }
    ]
  }),

  /**
   * New course announcement
   */
  newCourse: (courseName: string, organizationName: string): PushNotificationPayload => ({
    title: 'دورة جديدة متاحة! 📚',
    body: `دورة "${courseName}" من ${organizationName} متاحة الآن. استكشف محتوى جديد ومثير.`,
    icon: '/icons/new-course.png',
    tag: 'new-course',
    data: {
      type: 'COURSE',
      url: '/courses'
    },
    actions: [
      {
        action: 'explore-course',
        title: 'استكشاف الدورة'
      }
    ]
  }),

  /**
   * General platform announcement
   */
  announcement: (title: string, message: string, url?: string): PushNotificationPayload => ({
    title: title,
    body: message,
    icon: '/icons/announcement.png',
    tag: 'announcement',
    data: {
      type: 'GENERAL',
      url: url || '/dashboard'
    }
  })
};

/**
 * React hook for push notifications
 */
export function usePushNotifications(userId?: string) {
  if (typeof window === 'undefined') {
    return {
      isSupported: false,
      permissionStatus: 'denied' as NotificationPermission,
      isSubscribed: false,
      subscribe: async () => false,
      unsubscribe: async () => false,
      showLocal: () => {},
      initialize: async () => false
    };
  }

  const service = PushNotificationService.getInstance();

  return {
    isSupported: service.isSupported(),
    permissionStatus: service.getPermissionStatus(),
    isSubscribed: false, // This would be updated by a state hook
    subscribe: async () => {
      if (!userId) return false;
      const result = await service.subscribe(userId);
      return result !== null;
    },
    unsubscribe: async () => {
      if (!userId) return false;
      return await service.unsubscribe(userId);
    },
    showLocal: (payload: PushNotificationPayload) => {
      service.showLocalNotification(payload);
    },
    initialize: async () => {
      return await service.initialize();
    }
  };
}

// Export singleton instance for global use
export const pushNotifications = PushNotificationService.getInstance();