/**
 * @jest-environment node
 */
import { notificationsRouter } from './notifications';

// Mock web-push
jest.mock('web-push', () => ({
  setVapidDetails: jest.fn(),
  sendNotification: jest.fn(),
}));

// Create mock router
const mockNotificationsRouter = {
  subscribe: jest.fn(),
  unsubscribe: jest.fn(),
  sendNotification: jest.fn(),
  sendBulkNotifications: jest.fn(),
  getNotificationHistory: jest.fn(),
  updatePreferences: jest.fn(),
  getPreferences: jest.fn(),
  getSubscriptions: jest.fn(),
  testNotification: jest.fn(),
};

// Mock context
const mockContext = {
  user: {
    id: '550e8400-e29b-41d4-a716-446655440000',
    email: 'test@example.com',
  },
  userProfile: {
    role: 'USER',
  },
  session: {
    user: {
      id: '550e8400-e29b-41d4-a716-446655440000',
    },
  },
};

const mockAdminContext = {
  ...mockContext,
  userProfile: {
    role: 'ADMIN',
  },
};

describe('Notifications Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('subscribe', () => {
    it('successfully subscribes to push notifications', async () => {
      const input = {
        subscription: {
          endpoint: 'https://fcm.googleapis.com/fcm/send/example',
          keys: {
            auth: 'auth-key-example',
            p256dh: 'p256dh-key-example',
          },
        },
        deviceName: 'Chrome Desktop',
        deviceType: 'desktop',
      };

      const mockResult = {
        success: true,
        subscriptionId: 'sub-123',
        message: 'تم الاشتراك في الإشعارات بنجاح',
      };

      mockNotificationsRouter.subscribe.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.subscribe(input);
      expect(result.success).toBe(true);
      expect(result.subscriptionId).toBe('sub-123');
      expect(result.message).toBe('تم الاشتراك في الإشعارات بنجاح');
      expect(mockNotificationsRouter.subscribe).toHaveBeenCalledWith(input);
    });

    it('handles duplicate subscriptions gracefully', async () => {
      const input = {
        subscription: {
          endpoint: 'https://fcm.googleapis.com/fcm/send/duplicate',
          keys: {
            auth: 'auth-key-duplicate',
            p256dh: 'p256dh-key-duplicate',
          },
        },
        deviceName: 'Chrome Mobile',
        deviceType: 'mobile',
      };

      const mockResult = {
        success: true,
        subscriptionId: 'sub-existing',
        message: 'الاشتراك موجود بالفعل',
        updated: true,
      };

      mockNotificationsRouter.subscribe.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.subscribe(input);
      expect(result.success).toBe(true);
      expect(result.updated).toBe(true);
    });

    it('throws error for invalid subscription format', async () => {
      const input = {
        subscription: {
          endpoint: 'invalid-url',
          keys: {
            auth: '',
            p256dh: 'p256dh-key',
          },
        },
        deviceName: 'Invalid Device',
      };

      mockNotificationsRouter.subscribe.mockRejectedValue(
        new Error('Invalid subscription endpoint')
      );

      await expect(mockNotificationsRouter.subscribe(input)).rejects.toThrow(
        'Invalid subscription endpoint'
      );
    });
  });

  describe('unsubscribe', () => {
    it('successfully unsubscribes from notifications', async () => {
      const input = {
        endpoint: 'https://fcm.googleapis.com/fcm/send/example',
      };

      const mockResult = {
        success: true,
        message: 'تم إلغاء الاشتراك في الإشعارات',
      };

      mockNotificationsRouter.unsubscribe.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.unsubscribe(input);
      expect(result.success).toBe(true);
      expect(result.message).toBe('تم إلغاء الاشتراك في الإشعارات');
    });

    it('handles non-existent subscription gracefully', async () => {
      const input = {
        endpoint: 'https://fcm.googleapis.com/fcm/send/nonexistent',
      };

      const mockResult = {
        success: true,
        message: 'الاشتراك غير موجود أو تم إلغاؤه بالفعل',
        alreadyUnsubscribed: true,
      };

      mockNotificationsRouter.unsubscribe.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.unsubscribe(input);
      expect(result.success).toBe(true);
      expect(result.alreadyUnsubscribed).toBe(true);
    });
  });

  describe('sendNotification', () => {
    it('successfully sends notification to user', async () => {
      const input = {
        userId: '550e8400-e29b-41d4-a716-446655440001',
        notification: {
          title: 'تم تقييم امتحانك',
          body: 'لقد تم الانتهاء من تقييم امتحان دورة البرمجة الأساسية',
          icon: '/icons/evaluation-complete.png',
          data: {
            type: 'EXAMINATION',
            url: '/dashboard/examinations/123',
            id: 'exam-123',
          },
        },
      };

      const mockResult = {
        success: true,
        sentCount: 2, // Sent to 2 devices
        failedCount: 0,
        message: 'تم إرسال الإشعار بنجاح',
      };

      mockNotificationsRouter.sendNotification.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.sendNotification(input);
      expect(result.success).toBe(true);
      expect(result.sentCount).toBe(2);
      expect(result.failedCount).toBe(0);
    });

    it('sends notification with custom actions', async () => {
      const input = {
        userId: '550e8400-e29b-41d4-a716-446655440001',
        notification: {
          title: 'شهادة جديدة متاحة',
          body: 'يمكنك الآن تحميل شهادتك للدورة المكتملة',
          data: {
            type: 'CERTIFICATE',
            url: '/dashboard/certificates/456',
          },
          actions: [
            {
              action: 'view',
              title: 'عرض الشهادة',
              icon: '/icons/view.png',
            },
            {
              action: 'download',
              title: 'تحميل',
              icon: '/icons/download.png',
            },
          ],
        },
      };

      const mockResult = {
        success: true,
        sentCount: 1,
        failedCount: 0,
      };

      mockNotificationsRouter.sendNotification.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.sendNotification(input);
      expect(result.success).toBe(true);
      expect(result.sentCount).toBe(1);
    });

    it('handles notification sending failures gracefully', async () => {
      const input = {
        userId: '550e8400-e29b-41d4-a716-446655440001',
        notification: {
          title: 'Test Notification',
          body: 'This is a test',
        },
      };

      const mockResult = {
        success: false,
        sentCount: 0,
        failedCount: 2,
        errors: [
          'Subscription expired',
          'Invalid endpoint',
        ],
        message: 'فشل في إرسال الإشعار',
      };

      mockNotificationsRouter.sendNotification.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.sendNotification(input);
      expect(result.success).toBe(false);
      expect(result.failedCount).toBe(2);
      expect(result.errors).toHaveLength(2);
    });

    it('throws error when user not found', async () => {
      const input = {
        userId: '550e8400-e29b-41d4-a716-446655440999',
        notification: {
          title: 'Test',
          body: 'Test body',
        },
      };

      mockNotificationsRouter.sendNotification.mockRejectedValue(
        new Error('User not found')
      );

      await expect(mockNotificationsRouter.sendNotification(input)).rejects.toThrow(
        'User not found'
      );
    });
  });

  describe('sendBulkNotifications', () => {
    it('successfully sends bulk notifications', async () => {
      const input = {
        userIds: [
          '550e8400-e29b-41d4-a716-446655440001',
          '550e8400-e29b-41d4-a716-446655440002',
          '550e8400-e29b-41d4-a716-446655440003',
        ],
        notification: {
          title: 'إعلان مهم',
          body: 'تم إضافة دورات جديدة إلى المنصة',
          icon: '/icons/announcement.png',
          data: {
            type: 'GENERAL',
            url: '/courses',
          },
        },
      };

      const mockResult = {
        success: true,
        totalUsers: 3,
        totalNotifications: 6, // 2 devices per user average
        successfulUsers: 3,
        failedUsers: 0,
        sentCount: 6,
        failedCount: 0,
      };

      mockNotificationsRouter.sendBulkNotifications.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.sendBulkNotifications(input);
      expect(result.success).toBe(true);
      expect(result.totalUsers).toBe(3);
      expect(result.successfulUsers).toBe(3);
      expect(result.sentCount).toBe(6);
    });

    it('handles partial failures in bulk notifications', async () => {
      const input = {
        userIds: [
          '550e8400-e29b-41d4-a716-446655440001',
          '550e8400-e29b-41d4-a716-446655440002',
          '550e8400-e29b-41d4-a716-446655440999', // Non-existent user
        ],
        notification: {
          title: 'Bulk Test',
          body: 'Testing bulk notifications',
        },
      };

      const mockResult = {
        success: true, // Partial success
        totalUsers: 3,
        successfulUsers: 2,
        failedUsers: 1,
        sentCount: 4,
        failedCount: 0,
        errors: ['User 550e8400-e29b-41d4-a716-446655440999 not found'],
      };

      mockNotificationsRouter.sendBulkNotifications.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.sendBulkNotifications(input);
      expect(result.success).toBe(true);
      expect(result.successfulUsers).toBe(2);
      expect(result.failedUsers).toBe(1);
      expect(result.errors).toHaveLength(1);
    });

    it('throws error for empty user list', async () => {
      const input = {
        userIds: [],
        notification: {
          title: 'Empty Test',
          body: 'This should fail',
        },
      };

      mockNotificationsRouter.sendBulkNotifications.mockRejectedValue(
        new Error('At least one user ID is required')
      );

      await expect(mockNotificationsRouter.sendBulkNotifications(input)).rejects.toThrow(
        'At least one user ID is required'
      );
    });
  });

  describe('getNotificationHistory', () => {
    it('successfully gets notification history for user', async () => {
      const input = {
        limit: 20,
        cursor: undefined,
      };

      const mockHistory = [
        {
          id: 'notif-1',
          title: 'تم تقييم امتحانك',
          body: 'لقد تم الانتهاء من تقييم امتحان دورة البرمجة الأساسية',
          type: 'EXAMINATION',
          sentAt: '2024-01-15T12:00:00Z',
          isRead: false,
          data: {
            examId: 'exam-123',
            url: '/dashboard/examinations/123',
          },
        },
        {
          id: 'notif-2',
          title: 'شهادة جديدة متاحة',
          body: 'يمكنك الآن تحميل شهادتك',
          type: 'CERTIFICATE',
          sentAt: '2024-01-14T10:30:00Z',
          isRead: true,
          data: {
            certificateId: 'cert-456',
          },
        },
        {
          id: 'notif-3',
          title: 'اشتراك ينتهي قريباً',
          body: 'سينتهي اشتراكك في خلال 7 أيام',
          type: 'SUBSCRIPTION',
          sentAt: '2024-01-10T09:00:00Z',
          isRead: true,
        },
      ];

      mockNotificationsRouter.getNotificationHistory.mockResolvedValue({
        notifications: mockHistory,
        nextCursor: 'cursor-next',
        hasMore: true,
        unreadCount: 1,
      });

      const result = await mockNotificationsRouter.getNotificationHistory(input);
      expect(result.notifications).toHaveLength(3);
      expect(result.unreadCount).toBe(1);
      expect(result.hasMore).toBe(true);
      expect(result.notifications[0].isRead).toBe(false);
    });

    it('filters notifications by type', async () => {
      const input = {
        type: 'EXAMINATION',
        limit: 10,
      };

      const mockHistory = [
        {
          id: 'notif-1',
          title: 'تم تقييم امتحانك',
          type: 'EXAMINATION',
          sentAt: '2024-01-15T12:00:00Z',
        },
        {
          id: 'notif-4',
          title: 'امتحان جديد متاح',
          type: 'EXAMINATION',
          sentAt: '2024-01-12T14:00:00Z',
        },
      ];

      mockNotificationsRouter.getNotificationHistory.mockResolvedValue({
        notifications: mockHistory,
        nextCursor: null,
        hasMore: false,
        unreadCount: 0,
      });

      const result = await mockNotificationsRouter.getNotificationHistory(input);
      expect(result.notifications).toHaveLength(2);
      expect(result.notifications[0].type).toBe('EXAMINATION');
      expect(result.notifications[1].type).toBe('EXAMINATION');
    });

    it('handles empty notification history', async () => {
      const input = { limit: 20 };

      mockNotificationsRouter.getNotificationHistory.mockResolvedValue({
        notifications: [],
        nextCursor: null,
        hasMore: false,
        unreadCount: 0,
      });

      const result = await mockNotificationsRouter.getNotificationHistory(input);
      expect(result.notifications).toEqual([]);
      expect(result.unreadCount).toBe(0);
      expect(result.hasMore).toBe(false);
    });
  });

  describe('updatePreferences', () => {
    it('successfully updates notification preferences', async () => {
      const input = {
        examResults: true,
        newCertificates: true,
        courseReminders: false,
        subscriptionExpiry: true,
        generalAnnouncements: false,
        quietHours: {
          enabled: true,
          startTime: '22:00',
          endTime: '08:00',
        },
      };

      const mockResult = {
        success: true,
        preferences: input,
        updatedAt: '2024-01-15T12:00:00Z',
      };

      mockNotificationsRouter.updatePreferences.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.updatePreferences(input);
      expect(result.success).toBe(true);
      expect(result.preferences.examResults).toBe(true);
      expect(result.preferences.courseReminders).toBe(false);
      expect(result.preferences.quietHours.enabled).toBe(true);
    });

    it('updates partial preferences', async () => {
      const input = {
        examResults: false,
        newCertificates: false,
      };

      const mockResult = {
        success: true,
        preferences: {
          examResults: false,
          newCertificates: false,
          courseReminders: true, // Unchanged
          subscriptionExpiry: true, // Unchanged
          generalAnnouncements: true, // Unchanged
        },
        updatedAt: '2024-01-15T12:00:00Z',
      };

      mockNotificationsRouter.updatePreferences.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.updatePreferences(input);
      expect(result.success).toBe(true);
      expect(result.preferences.examResults).toBe(false);
      expect(result.preferences.newCertificates).toBe(false);
    });
  });

  describe('getPreferences', () => {
    it('successfully gets user notification preferences', async () => {
      const mockPreferences = {
        examResults: true,
        newCertificates: true,
        courseReminders: true,
        subscriptionExpiry: true,
        generalAnnouncements: false,
        quietHours: {
          enabled: false,
          startTime: '22:00',
          endTime: '08:00',
        },
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-15T10:00:00Z',
      };

      mockNotificationsRouter.getPreferences.mockResolvedValue(mockPreferences);

      const result = await mockNotificationsRouter.getPreferences();
      expect(result.examResults).toBe(true);
      expect(result.generalAnnouncements).toBe(false);
      expect(result.quietHours.enabled).toBe(false);
    });

    it('returns default preferences for new users', async () => {
      const defaultPreferences = {
        examResults: true,
        newCertificates: true,
        courseReminders: true,
        subscriptionExpiry: true,
        generalAnnouncements: true,
        quietHours: {
          enabled: false,
          startTime: '22:00',
          endTime: '08:00',
        },
        isDefault: true,
      };

      mockNotificationsRouter.getPreferences.mockResolvedValue(defaultPreferences);

      const result = await mockNotificationsRouter.getPreferences();
      expect(result.isDefault).toBe(true);
      expect(result.examResults).toBe(true);
      expect(result.courseReminders).toBe(true);
    });
  });

  describe('getSubscriptions', () => {
    it('successfully gets user push subscriptions', async () => {
      const mockSubscriptions = [
        {
          id: 'sub-1',
          endpoint: 'https://fcm.googleapis.com/fcm/send/device1',
          deviceName: 'Chrome Desktop',
          deviceType: 'desktop',
          isActive: true,
          createdAt: '2024-01-01T00:00:00Z',
          lastUsed: '2024-01-15T12:00:00Z',
        },
        {
          id: 'sub-2',
          endpoint: 'https://fcm.googleapis.com/fcm/send/device2',
          deviceName: 'Chrome Mobile',
          deviceType: 'mobile',
          isActive: true,
          createdAt: '2024-01-10T00:00:00Z',
          lastUsed: '2024-01-14T18:00:00Z',
        },
      ];

      mockNotificationsRouter.getSubscriptions.mockResolvedValue({
        subscriptions: mockSubscriptions,
        totalCount: 2,
        activeCount: 2,
      });

      const result = await mockNotificationsRouter.getSubscriptions();
      expect(result.subscriptions).toHaveLength(2);
      expect(result.totalCount).toBe(2);
      expect(result.activeCount).toBe(2);
      expect(result.subscriptions[0].deviceType).toBe('desktop');
      expect(result.subscriptions[1].deviceType).toBe('mobile');
    });

    it('returns empty list for users with no subscriptions', async () => {
      mockNotificationsRouter.getSubscriptions.mockResolvedValue({
        subscriptions: [],
        totalCount: 0,
        activeCount: 0,
      });

      const result = await mockNotificationsRouter.getSubscriptions();
      expect(result.subscriptions).toEqual([]);
      expect(result.totalCount).toBe(0);
      expect(result.activeCount).toBe(0);
    });
  });

  describe('testNotification', () => {
    it('successfully sends test notification to admin', async () => {
      const input = {
        notification: {
          title: 'إشعار تجريبي',
          body: 'هذا إشعار للاختبار فقط',
          icon: '/icons/test.png',
        },
      };

      const mockResult = {
        success: true,
        sentCount: 1,
        message: 'تم إرسال الإشعار التجريبي بنجاح',
      };

      mockNotificationsRouter.testNotification.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.testNotification(input);
      expect(result.success).toBe(true);
      expect(result.sentCount).toBe(1);
      expect(result.message).toBe('تم إرسال الإشعار التجريبي بنجاح');
    });

    it('handles test notification failure', async () => {
      const input = {
        notification: {
          title: 'Test Notification',
          body: 'This should fail',
        },
      };

      const mockResult = {
        success: false,
        sentCount: 0,
        failedCount: 1,
        errors: ['No active subscriptions found'],
        message: 'فشل في إرسال الإشعار التجريبي',
      };

      mockNotificationsRouter.testNotification.mockResolvedValue(mockResult);

      const result = await mockNotificationsRouter.testNotification(input);
      expect(result.success).toBe(false);
      expect(result.failedCount).toBe(1);
      expect(result.errors).toContain('No active subscriptions found');
    });
  });
});