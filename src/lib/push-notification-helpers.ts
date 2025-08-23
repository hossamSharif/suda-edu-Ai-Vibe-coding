/**
 * Push Notification Helper Functions
 * 
 * Provides convenient functions for sending different types of push notifications
 * integrated with the examination, evaluation, and certificate systems
 */

import { NotificationTemplates } from '@/lib/push-notifications';
import { TRPCContext } from '@/server/api/trpc';

/**
 * Push notification helper class for server-side usage
 */
export class PushNotificationHelpers {
  
  /**
   * Send examination submission notification
   */
  static async notifyExaminationSubmitted(
    ctx: TRPCContext,
    data: {
      userId: string;
      userEmail: string;
      userName: string;
      examTitle: string;
      courseName: string;
      submissionId: string;
    }
  ): Promise<void> {
    try {
      // Create notification payload
      const payload = NotificationTemplates.examinationSubmitted(
        data.examTitle,
        data.courseName
      );

      // Add submission-specific data
      payload.data = {
        ...payload.data,
        id: data.submissionId,
        url: `/dashboard/examinations/${data.submissionId}`
      };

      // Send push notification (this would use the tRPC router)
      // For now, we'll log it - this will be integrated when web-push is installed
      console.log('📤 Would send push notification:', {
        userId: data.userId,
        payload,
        type: 'EXAMINATION_SUBMITTED'
      });

      // TODO: Uncomment when web-push is available
      /*
      await ctx.db.notifications.sendPushNotification.mutate({
        userId: data.userId,
        payload
      });
      */

    } catch (error) {
      console.error('Failed to send examination submitted notification:', error);
      // Don't throw - push notifications are non-critical
    }
  }

  /**
   * Send examination under evaluation notification
   */
  static async notifyExaminationUnderEvaluation(
    ctx: TRPCContext,
    data: {
      userId: string;
      userEmail: string;
      userName: string;
      examTitle: string;
      submissionId: string;
      evaluatorName?: string;
    }
  ): Promise<void> {
    try {
      const payload = NotificationTemplates.examinationUnderEvaluation(data.examTitle);
      
      payload.data = {
        ...payload.data,
        id: data.submissionId,
        url: `/dashboard/examinations/${data.submissionId}`
      };

      // Add evaluator info if available
      if (data.evaluatorName) {
        payload.body = `جاري تقييم امتحان "${data.examTitle}" من قبل ${data.evaluatorName}. ستصلك النتيجة قريباً.`;
      }

      console.log('📤 Would send push notification:', {
        userId: data.userId,
        payload,
        type: 'EXAMINATION_UNDER_EVALUATION'
      });

      // TODO: Uncomment when web-push is available
      /*
      await ctx.db.notifications.sendPushNotification.mutate({
        userId: data.userId,
        payload
      });
      */

    } catch (error) {
      console.error('Failed to send examination under evaluation notification:', error);
    }
  }

  /**
   * Send examination evaluation complete notification
   */
  static async notifyExaminationComplete(
    ctx: TRPCContext,
    data: {
      userId: string;
      userEmail: string;
      userName: string;
      examTitle: string;
      submissionId: string;
      passed: boolean;
      percentage?: number;
      obtainedPoints?: number;
      totalPoints?: number;
      certificateGenerated?: boolean;
      certificateId?: string;
    }
  ): Promise<void> {
    try {
      const payload = NotificationTemplates.examinationComplete(
        data.examTitle,
        data.passed,
        data.percentage
      );

      payload.data = {
        ...payload.data,
        id: data.submissionId,
        url: `/dashboard/examinations/${data.submissionId}/results`
      };

      // Add certificate action if generated
      if (data.certificateGenerated && data.certificateId) {
        payload.actions = [
          ...(payload.actions || []),
          {
            action: 'view-certificate',
            title: 'عرض الشهادة'
          }
        ];
        payload.data.certificateId = data.certificateId;
      }

      // Customize message with detailed score info
      if (data.obtainedPoints && data.totalPoints) {
        payload.body = `امتحان "${data.examTitle}" - النتيجة: ${data.obtainedPoints}/${data.totalPoints} (${data.percentage}%). ${data.passed ? 'مبروك!' : 'يمكنك إعادة المحاولة.'}`;
      }

      console.log('📤 Would send push notification:', {
        userId: data.userId,
        payload,
        type: 'EXAMINATION_COMPLETE'
      });

      // TODO: Uncomment when web-push is available
      /*
      await ctx.db.notifications.sendPushNotification.mutate({
        userId: data.userId,
        payload
      });
      */

    } catch (error) {
      console.error('Failed to send examination complete notification:', error);
    }
  }

  /**
   * Send certificate ready notification
   */
  static async notifyCertificateReady(
    ctx: TRPCContext,
    data: {
      userId: string;
      userEmail: string;
      userName: string;
      courseName: string;
      certificateId: string;
      certificateNumber: string;
      pdfUrl?: string;
    }
  ): Promise<void> {
    try {
      const payload = NotificationTemplates.certificateReady(
        data.courseName,
        data.certificateId
      );

      payload.data = {
        ...payload.data,
        id: data.certificateId,
        url: `/dashboard/certificates/${data.certificateId}`
      };

      // Add certificate preview image if available
      if (data.pdfUrl) {
        payload.image = `/api/certificates/${data.certificateId}/preview`;
      }

      // Add certificate number to body
      payload.body = `تم إنشاء شهادة دورة "${data.courseName}" بنجاح (رقم الشهادة: ${data.certificateNumber}). يمكنك الآن تنزيلها ومشاركتها.`;

      console.log('📤 Would send push notification:', {
        userId: data.userId,
        payload,
        type: 'CERTIFICATE_READY'
      });

      // TODO: Uncomment when web-push is available
      /*
      await ctx.db.notifications.sendPushNotification.mutate({
        userId: data.userId,
        payload
      });
      */

    } catch (error) {
      console.error('Failed to send certificate ready notification:', error);
    }
  }

  /**
   * Send subscription approved notification
   */
  static async notifySubscriptionApproved(
    ctx: TRPCContext,
    data: {
      userId: string;
      userEmail: string;
      userName: string;
      courseName: string;
      courseId: string;
      subscriptionId: string;
      paymentMethod?: string;
    }
  ): Promise<void> {
    try {
      const payload = NotificationTemplates.subscriptionApproved(data.courseName);

      payload.data = {
        ...payload.data,
        id: data.subscriptionId,
        url: `/courses/${data.courseId}`
      };

      // Customize message based on payment method
      if (data.paymentMethod === 'BANK_TRANSFER' || data.paymentMethod === 'CASH') {
        payload.body = `تمت الموافقة على اشتراكك في دورة "${data.courseName}" بعد تأكيد الدفع. يمكنك الآن البدء في التعلم.`;
      }

      console.log('📤 Would send push notification:', {
        userId: data.userId,
        payload,
        type: 'SUBSCRIPTION_APPROVED'
      });

      // TODO: Uncomment when web-push is available
      /*
      await ctx.db.notifications.sendPushNotification.mutate({
        userId: data.userId,
        payload
      });
      */

    } catch (error) {
      console.error('Failed to send subscription approved notification:', error);
    }
  }

  /**
   * Send new course announcement
   */
  static async notifyNewCourse(
    ctx: TRPCContext,
    data: {
      courseName: string;
      courseId: string;
      organizationName: string;
      targetUserIds?: string[];
      category?: string;
      description?: string;
    }
  ): Promise<void> {
    try {
      const payload = NotificationTemplates.newCourse(
        data.courseName,
        data.organizationName
      );

      payload.data = {
        ...payload.data,
        id: data.courseId,
        url: `/courses/${data.courseId}`
      };

      // Add description if available
      if (data.description) {
        payload.body = `دورة "${data.courseName}" من ${data.organizationName} متاحة الآن. ${data.description}`;
      }

      // Add category-specific tag
      if (data.category) {
        payload.tag = `new-course-${data.category}`;
      }

      console.log('📤 Would send bulk push notification:', {
        targetUsers: data.targetUserIds?.length || 'all_users',
        payload,
        type: 'NEW_COURSE'
      });

      // TODO: Uncomment when web-push is available
      /*
      if (data.targetUserIds && data.targetUserIds.length > 0) {
        await ctx.db.notifications.sendBulkPushNotifications.mutate({
          userIds: data.targetUserIds,
          payload
        });
      } else {
        // Send to all users with course announcements enabled
        const { data: activeUsers } = await ctx.supabase
          .from('user_profiles')
          .select('id')
          .eq('notifications_enabled', true);
        
        if (activeUsers && activeUsers.length > 0) {
          await ctx.db.notifications.sendBulkPushNotifications.mutate({
            userIds: activeUsers.map(u => u.id),
            payload
          });
        }
      }
      */

    } catch (error) {
      console.error('Failed to send new course notification:', error);
    }
  }

  /**
   * Send general platform announcement
   */
  static async notifyAnnouncement(
    ctx: TRPCContext,
    data: {
      title: string;
      message: string;
      targetUserIds?: string[];
      url?: string;
      imageUrl?: string;
      priority?: 'low' | 'normal' | 'high';
    }
  ): Promise<void> {
    try {
      const payload = NotificationTemplates.announcement(
        data.title,
        data.message,
        data.url
      );

      // Add image if provided
      if (data.imageUrl) {
        payload.image = data.imageUrl;
      }

      // Set interaction requirement based on priority
      if (data.priority === 'high') {
        payload.requireInteraction = true;
        payload.tag = `announcement-high-${Date.now()}`;
      }

      console.log('📤 Would send announcement push notification:', {
        targetUsers: data.targetUserIds?.length || 'all_users',
        payload,
        priority: data.priority || 'normal',
        type: 'ANNOUNCEMENT'
      });

      // TODO: Uncomment when web-push is available
      /*
      if (data.targetUserIds && data.targetUserIds.length > 0) {
        await ctx.db.notifications.sendBulkPushNotifications.mutate({
          userIds: data.targetUserIds,
          payload
        });
      } else {
        // Send to all users
        const { data: activeUsers } = await ctx.supabase
          .from('user_profiles')
          .select('id')
          .eq('notifications_enabled', true);
        
        if (activeUsers && activeUsers.length > 0) {
          await ctx.db.notifications.sendBulkPushNotifications.mutate({
            userIds: activeUsers.map(u => u.id),
            payload,
            batchSize: data.priority === 'high' ? 20 : 50
          });
        }
      }
      */

    } catch (error) {
      console.error('Failed to send announcement notification:', error);
    }
  }

  /**
   * Send reminder notification (e.g., exam deadline, course progress)
   */
  static async notifyReminder(
    ctx: TRPCContext,
    data: {
      userId: string;
      type: 'EXAM_DEADLINE' | 'COURSE_PROGRESS' | 'SUBSCRIPTION_EXPIRY';
      title: string;
      message: string;
      actionUrl?: string;
      deadline?: Date;
    }
  ): Promise<void> {
    try {
      const payload = {
        title: data.title,
        body: data.message,
        icon: '/icons/reminder.png',
        badge: '/icons/badge-72x72.png',
        tag: `reminder-${data.type.toLowerCase()}`,
        requireInteraction: true,
        data: {
          type: 'GENERAL' as const,
          url: data.actionUrl || '/dashboard'
        },
        actions: [
          {
            action: 'view-details',
            title: 'عرض التفاصيل'
          },
          {
            action: 'dismiss',
            title: 'تجاهل'
          }
        ]
      };

      // Add deadline info if provided
      if (data.deadline) {
        const timeUntilDeadline = data.deadline.getTime() - Date.now();
        const daysLeft = Math.ceil(timeUntilDeadline / (1000 * 60 * 60 * 24));
        
        if (daysLeft <= 1) {
          payload.body = `${data.message} - متبقي أقل من 24 ساعة!`;
          payload.requireInteraction = true;
        } else if (daysLeft <= 3) {
          payload.body = `${data.message} - متبقي ${daysLeft} أيام`;
        }
      }

      console.log('📤 Would send reminder push notification:', {
        userId: data.userId,
        payload,
        type: `REMINDER_${data.type}`
      });

      // TODO: Uncomment when web-push is available
      /*
      await ctx.db.notifications.sendPushNotification.mutate({
        userId: data.userId,
        payload
      });
      */

    } catch (error) {
      console.error('Failed to send reminder notification:', error);
    }
  }
}

/**
 * Client-side helper for testing notifications
 */
export class ClientPushNotificationHelpers {
  
  /**
   * Test push notification with different templates
   */
  static testNotification(type: 'examination' | 'certificate' | 'subscription' | 'announcement') {
    const { showLocal } = require('@/lib/push-notifications').usePushNotifications();
    
    switch (type) {
      case 'examination':
        showLocal(NotificationTemplates.examinationComplete('امتحان الرياضيات', true, 85));
        break;
        
      case 'certificate':
        showLocal(NotificationTemplates.certificateReady('دورة البرمجة الأساسية', 'cert-123'));
        break;
        
      case 'subscription':
        showLocal(NotificationTemplates.subscriptionApproved('دورة تطوير المواقع'));
        break;
        
      case 'announcement':
        showLocal(NotificationTemplates.announcement(
          'إعلان مهم',
          'تم إطلاق ميزات جديدة في المنصة التعليمية'
        ));
        break;
    }
  }
  
  /**
   * Request notification permission with user-friendly prompt
   */
  static async requestPermissionWithPrompt(): Promise<boolean> {
    if (!('Notification' in window)) {
      alert('هذا المتصفح لا يدعم الإشعارات');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    // Show custom prompt explaining benefits
    const userWantsNotifications = confirm(`
هل تريد تفعيل الإشعارات؟

ستساعدك الإشعارات في:
• معرفة نتائج الامتحانات فور توفرها
• الحصول على الشهادات الجديدة
• متابعة حالة اشتراكاتك
• عدم تفويت الدورات والإعلانات المهمة

يمكنك إلغاء تفعيل الإشعارات في أي وقت من الإعدادات.
    `);

    if (!userWantsNotifications) {
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
}

// Export helper functions for easy import
export {
  NotificationTemplates
} from '@/lib/push-notifications';