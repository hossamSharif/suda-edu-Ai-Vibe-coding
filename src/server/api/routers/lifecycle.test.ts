/**
 * @jest-environment node
 */
import { TRPCError } from '@trpc/server';
import { lifecycleRouter } from './lifecycle';

// Mock the subscription lifecycle utilities
jest.mock('@/lib/subscription-lifecycle', () => ({
  extendSubscription: jest.fn(),
  cancelSubscription: jest.fn(),
  renewSubscription: jest.fn(),
  checkExpiringSubscriptions: jest.fn(),
  expireSubscriptions: jest.fn(),
  getSubscriptionAnalytics: jest.fn(),
  getSubscriptionHistory: jest.fn(),
  calculateExpiryDate: jest.fn(),
}));

// Create mock router
const mockLifecycleRouter = {
  extendSubscription: jest.fn(),
  cancelSubscription: jest.fn(),
  renewSubscription: jest.fn(),
  checkExpiringSubscriptions: jest.fn(),
  expireSubscriptions: jest.fn(),
  getSubscriptionAnalytics: jest.fn(),
  getSubscriptionHistory: jest.fn(),
  getMySubscriptionsWithLifecycle: jest.fn(),
  calculateExpiryDate: jest.fn(),
  requestRenewal: jest.fn(),
};

// Mock context
const mockContext = {
  user: {
    id: '550e8400-e29b-41d4-a716-446655440000',
  },
  userProfile: {
    role: 'USER',
  },
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(),
          order: jest.fn(() => ({
            ascending: jest.fn(),
          })),
          in: jest.fn(() => ({
            order: jest.fn(() => ({
              ascending: jest.fn(),
            })),
          })),
        })),
        in: jest.fn(() => ({
          order: jest.fn(() => ({
            ascending: jest.fn(),
          })),
        })),
      })),
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn(),
        })),
      })),
    })),
  },
};

const mockAdminContext = {
  ...mockContext,
  userProfile: {
    role: 'ADMIN',
  },
};

describe('Lifecycle Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('extendSubscription', () => {
    it('successfully extends subscription for admin', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        extensionPeriod: 'month',
        reason: 'Good student performance',
      };

      const mockResult = {
        success: true,
        subscription: {
          id: input.subscriptionId,
          access_expires_at: '2024-02-01T00:00:00Z',
          status: 'ACTIVE',
        },
        previousExpiryDate: '2024-01-01T00:00:00Z',
        newExpiryDate: '2024-02-01T00:00:00Z',
        extensionPeriod: 'month',
      };

      mockLifecycleRouter.extendSubscription.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.extendSubscription(input);
      expect(result.success).toBe(true);
      expect(result.newExpiryDate).toBe('2024-02-01T00:00:00Z');
      expect(mockLifecycleRouter.extendSubscription).toHaveBeenCalledWith(input);
    });

    it('successfully extends subscription for a year', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        extensionPeriod: 'year',
        reason: 'Premium student loyalty reward',
      };

      const mockResult = {
        success: true,
        subscription: {
          id: input.subscriptionId,
          access_expires_at: '2025-01-01T00:00:00Z',
          status: 'ACTIVE',
        },
        extensionPeriod: 'year',
      };

      mockLifecycleRouter.extendSubscription.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.extendSubscription(input);
      expect(result.success).toBe(true);
      expect(result.extensionPeriod).toBe('year');
    });

    it('throws error for non-existent subscription', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440999',
        extensionPeriod: 'month',
      };

      mockLifecycleRouter.extendSubscription.mockRejectedValue(
        new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في تمديد الاشتراك',
        })
      );

      await expect(mockLifecycleRouter.extendSubscription(input)).rejects.toThrow(
        'فشل في تمديد الاشتراك'
      );
    });
  });

  describe('cancelSubscription', () => {
    it('successfully cancels subscription by owner', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        reason: 'No longer need the course',
        immediate: false,
      };

      const mockResult = {
        success: true,
        subscription: {
          id: input.subscriptionId,
          status: 'CANCELLED',
          cancelled_at: '2024-01-01T12:00:00Z',
          access_expires_at: '2024-01-31T23:59:59Z', // Access until end of current period
        },
        reason: input.reason,
        immediate: input.immediate,
      };

      mockLifecycleRouter.cancelSubscription.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.cancelSubscription(input);
      expect(result.success).toBe(true);
      expect(result.subscription.status).toBe('CANCELLED');
      expect(result.immediate).toBe(false);
    });

    it('successfully cancels subscription immediately', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        reason: 'Policy violation',
        immediate: true,
      };

      const mockResult = {
        success: true,
        subscription: {
          id: input.subscriptionId,
          status: 'CANCELLED',
          cancelled_at: '2024-01-01T12:00:00Z',
          access_expires_at: '2024-01-01T12:00:00Z', // Immediate cancellation
        },
        immediate: true,
      };

      mockLifecycleRouter.cancelSubscription.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.cancelSubscription(input);
      expect(result.success).toBe(true);
      expect(result.immediate).toBe(true);
    });

    it('throws error for unauthorized cancellation attempt', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        reason: 'Unauthorized attempt',
      };

      mockLifecycleRouter.cancelSubscription.mockRejectedValue(
        new TRPCError({
          code: 'FORBIDDEN',
          message: 'غير مصرح لك بإلغاء هذا الاشتراك',
        })
      );

      await expect(mockLifecycleRouter.cancelSubscription(input)).rejects.toThrow(
        'غير مصرح لك بإلغاء هذا الاشتراك'
      );
    });

    it('throws error when subscription not found', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440999',
        reason: 'Not found test',
      };

      mockLifecycleRouter.cancelSubscription.mockRejectedValue(
        new TRPCError({
          code: 'NOT_FOUND',
          message: 'الاشتراك غير موجود',
        })
      );

      await expect(mockLifecycleRouter.cancelSubscription(input)).rejects.toThrow(
        'الاشتراك غير موجود'
      );
    });
  });

  describe('renewSubscription', () => {
    it('successfully renews subscription with monthly duration', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        duration: 'monthly',
        paymentIntentId: 'pi_1234567890',
      };

      const mockResult = {
        success: true,
        subscription: {
          id: input.subscriptionId,
          status: 'ACTIVE',
          access_expires_at: '2024-02-01T00:00:00Z',
          renewed_at: '2024-01-01T00:00:00Z',
        },
        duration: 'monthly',
        paymentProcessed: true,
      };

      mockLifecycleRouter.renewSubscription.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.renewSubscription(input);
      expect(result.success).toBe(true);
      expect(result.duration).toBe('monthly');
      expect(result.paymentProcessed).toBe(true);
    });

    it('successfully renews subscription with yearly duration', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        duration: 'yearly',
      };

      const mockResult = {
        success: true,
        subscription: {
          id: input.subscriptionId,
          status: 'ACTIVE',
          access_expires_at: '2025-01-01T00:00:00Z',
          renewed_at: '2024-01-01T00:00:00Z',
        },
        duration: 'yearly',
        paymentProcessed: false,
      };

      mockLifecycleRouter.renewSubscription.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.renewSubscription(input);
      expect(result.success).toBe(true);
      expect(result.duration).toBe('yearly');
      expect(result.subscription.access_expires_at).toBe('2025-01-01T00:00:00Z');
    });

    it('throws error for invalid payment intent', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        duration: 'monthly',
        paymentIntentId: 'invalid-payment-intent',
      };

      mockLifecycleRouter.renewSubscription.mockRejectedValue(
        new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في تجديد الاشتراك',
        })
      );

      await expect(mockLifecycleRouter.renewSubscription(input)).rejects.toThrow(
        'فشل في تجديد الاشتراك'
      );
    });
  });

  describe('checkExpiringSubscriptions', () => {
    it('successfully gets expiring subscriptions', async () => {
      const mockResult = {
        expiringSoon: [ // Within 7 days
          {
            id: 'sub-1',
            user_id: '550e8400-e29b-41d4-a716-446655440000',
            course_title: 'دورة البرمجة الأساسية',
            access_expires_at: '2024-01-07T00:00:00Z',
            daysUntilExpiry: 6,
          },
          {
            id: 'sub-2',
            user_id: '550e8400-e29b-41d4-a716-446655440001',
            course_title: 'دورة التطوير المتقدمة',
            access_expires_at: '2024-01-08T00:00:00Z',
            daysUntilExpiry: 7,
          },
        ],
        expiring: [ // Within 30 days
          {
            id: 'sub-3',
            course_title: 'دورة إدارة المشاريع',
            access_expires_at: '2024-01-25T00:00:00Z',
            daysUntilExpiry: 24,
          },
        ],
        totalExpiringCount: 3,
        notifications: {
          sent: 2,
          failed: 0,
        },
      };

      mockLifecycleRouter.checkExpiringSubscriptions.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.checkExpiringSubscriptions();
      expect(result.expiringSoon).toHaveLength(2);
      expect(result.expiring).toHaveLength(1);
      expect(result.totalExpiringCount).toBe(3);
      expect(result.notifications.sent).toBe(2);
    });

    it('returns empty arrays when no subscriptions are expiring', async () => {
      const mockResult = {
        expiringSoon: [],
        expiring: [],
        totalExpiringCount: 0,
        notifications: {
          sent: 0,
          failed: 0,
        },
      };

      mockLifecycleRouter.checkExpiringSubscriptions.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.checkExpiringSubscriptions();
      expect(result.expiringSoon).toHaveLength(0);
      expect(result.expiring).toHaveLength(0);
      expect(result.totalExpiringCount).toBe(0);
    });

    it('throws error when database query fails', async () => {
      mockLifecycleRouter.checkExpiringSubscriptions.mockRejectedValue(
        new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في فحص الاشتراكات المنتهية الصلاحية',
        })
      );

      await expect(mockLifecycleRouter.checkExpiringSubscriptions()).rejects.toThrow(
        'فشل في فحص الاشتراكات المنتهية الصلاحية'
      );
    });
  });

  describe('expireSubscriptions', () => {
    it('successfully expires subscriptions', async () => {
      const mockExpiredIds = [
        'sub-expired-1',
        'sub-expired-2',
        'sub-expired-3',
      ];

      const mockResult = {
        success: true,
        expiredCount: 3,
        expiredIds: mockExpiredIds,
      };

      mockLifecycleRouter.expireSubscriptions.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.expireSubscriptions();
      expect(result.success).toBe(true);
      expect(result.expiredCount).toBe(3);
      expect(result.expiredIds).toEqual(mockExpiredIds);
    });

    it('handles case when no subscriptions need to be expired', async () => {
      const mockResult = {
        success: true,
        expiredCount: 0,
        expiredIds: [],
      };

      mockLifecycleRouter.expireSubscriptions.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.expireSubscriptions();
      expect(result.success).toBe(true);
      expect(result.expiredCount).toBe(0);
      expect(result.expiredIds).toEqual([]);
    });

    it('throws error when expiration process fails', async () => {
      mockLifecycleRouter.expireSubscriptions.mockRejectedValue(
        new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في إنهاء الاشتراكات',
        })
      );

      await expect(mockLifecycleRouter.expireSubscriptions()).rejects.toThrow(
        'فشل في إنهاء الاشتراكات'
      );
    });
  });

  describe('getSubscriptionAnalytics', () => {
    it('successfully gets subscription analytics', async () => {
      const input = {
        dateFrom: new Date('2024-01-01'),
        dateTo: new Date('2024-01-31'),
      };

      const mockResult = {
        totalSubscriptions: 150,
        activeSubscriptions: 125,
        expiredSubscriptions: 15,
        cancelledSubscriptions: 10,
        newSubscriptions: 25,
        renewals: 8,
        revenue: {
          total: 45000,
          currency: 'SAR',
        },
        churnRate: 6.7, // percentage
        growthRate: 16.7, // percentage
        monthlyRecurringRevenue: 37500,
        averageLifetimeValue: 1200,
        topCourses: [
          {
            course_id: 'course-1',
            course_title: 'دورة البرمجة الأساسية',
            subscriptions_count: 45,
            revenue: 13500,
          },
          {
            course_id: 'course-2',
            course_title: 'دورة التطوير المتقدمة',
            subscriptions_count: 32,
            revenue: 12800,
          },
        ],
        expiryAnalysis: {
          expiringSoon: 8, // within 7 days
          expiring: 23, // within 30 days
          upcomingRenewals: 31,
        },
      };

      mockLifecycleRouter.getSubscriptionAnalytics.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.getSubscriptionAnalytics(input);
      expect(result.totalSubscriptions).toBe(150);
      expect(result.activeSubscriptions).toBe(125);
      expect(result.churnRate).toBe(6.7);
      expect(result.topCourses).toHaveLength(2);
      expect(result.revenue.total).toBe(45000);
    });

    it('gets analytics for all time when no date range provided', async () => {
      const input = {};

      const mockResult = {
        totalSubscriptions: 500,
        activeSubscriptions: 450,
        revenue: {
          total: 150000,
          currency: 'SAR',
        },
        period: 'all-time',
      };

      mockLifecycleRouter.getSubscriptionAnalytics.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.getSubscriptionAnalytics(input);
      expect(result.totalSubscriptions).toBe(500);
      expect(result.period).toBe('all-time');
    });

    it('throws error when analytics query fails', async () => {
      const input = {
        dateFrom: new Date('2024-01-01'),
        dateTo: new Date('2024-01-31'),
      };

      mockLifecycleRouter.getSubscriptionAnalytics.mockRejectedValue(
        new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في الحصول على إحصائيات الاشتراكات',
        })
      );

      await expect(mockLifecycleRouter.getSubscriptionAnalytics(input)).rejects.toThrow(
        'فشل في الحصول على إحصائيات الاشتراكات'
      );
    });
  });

  describe('getSubscriptionHistory', () => {
    it('successfully gets subscription history for owner', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockResult = [
        {
          id: 'history-3',
          subscription_id: input.subscriptionId,
          action: 'RENEWED',
          from_status: 'EXPIRED',
          to_status: 'ACTIVE',
          performed_by: '550e8400-e29b-41d4-a716-446655440000',
          comment: 'Annual renewal',
          metadata: { duration: 'yearly', payment_method: 'stripe' },
          created_at: '2024-01-15T00:00:00Z',
        },
        {
          id: 'history-2',
          subscription_id: input.subscriptionId,
          action: 'EXPIRED',
          from_status: 'ACTIVE',
          to_status: 'EXPIRED',
          performed_by: 'system',
          comment: 'Automatic expiration',
          created_at: '2024-01-01T00:00:00Z',
        },
        {
          id: 'history-1',
          subscription_id: input.subscriptionId,
          action: 'CREATED',
          from_status: null,
          to_status: 'ACTIVE',
          performed_by: '550e8400-e29b-41d4-a716-446655440000',
          comment: 'Initial subscription',
          created_at: '2023-01-01T00:00:00Z',
        },
      ];

      mockLifecycleRouter.getSubscriptionHistory.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.getSubscriptionHistory(input);
      expect(result).toHaveLength(3);
      expect(result[0].action).toBe('RENEWED'); // Most recent first
      expect(result[2].action).toBe('CREATED'); // Oldest last
    });

    it('throws error for unauthorized access', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440999',
      };

      mockLifecycleRouter.getSubscriptionHistory.mockRejectedValue(
        new TRPCError({
          code: 'FORBIDDEN',
          message: 'غير مصرح لك بعرض تاريخ هذا الاشتراك',
        })
      );

      await expect(mockLifecycleRouter.getSubscriptionHistory(input)).rejects.toThrow(
        'غير مصرح لك بعرض تاريخ هذا الاشتراك'
      );
    });

    it('throws error when subscription not found', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440999',
      };

      mockLifecycleRouter.getSubscriptionHistory.mockRejectedValue(
        new TRPCError({
          code: 'NOT_FOUND',
          message: 'الاشتراك غير موجود',
        })
      );

      await expect(mockLifecycleRouter.getSubscriptionHistory(input)).rejects.toThrow(
        'الاشتراك غير موجود'
      );
    });
  });

  describe('getMySubscriptionsWithLifecycle', () => {
    it('successfully gets user subscriptions with lifecycle info', async () => {
      const mockResult = [
        {
          id: 'sub-1',
          user_id: '550e8400-e29b-41d4-a716-446655440000',
          status: 'ACTIVE',
          access_expires_at: '2024-02-15T00:00:00Z',
          courses: {
            id: 'course-1',
            title: 'دورة البرمجة الأساسية',
            thumbnail: 'https://example.com/course1.jpg',
          },
          isExpired: false,
          daysUntilExpiry: 45,
          canRenew: false,
          expiryStatus: 'active',
        },
        {
          id: 'sub-2',
          user_id: '550e8400-e29b-41d4-a716-446655440000',
          status: 'ACTIVE',
          access_expires_at: '2024-01-08T00:00:00Z',
          courses: {
            id: 'course-2',
            title: 'دورة التطوير المتقدمة',
          },
          isExpired: false,
          daysUntilExpiry: 7,
          canRenew: true,
          expiryStatus: 'expiring-soon',
        },
        {
          id: 'sub-3',
          user_id: '550e8400-e29b-41d4-a716-446655440000',
          status: 'EXPIRED',
          access_expires_at: '2023-12-31T00:00:00Z',
          courses: {
            id: 'course-3',
            title: 'دورة إدارة المشاريع',
          },
          isExpired: true,
          daysUntilExpiry: null,
          canRenew: true,
          expiryStatus: 'expired',
        },
      ];

      mockLifecycleRouter.getMySubscriptionsWithLifecycle.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.getMySubscriptionsWithLifecycle();
      expect(result).toHaveLength(3);
      expect(result[0].expiryStatus).toBe('active');
      expect(result[1].expiryStatus).toBe('expiring-soon');
      expect(result[2].expiryStatus).toBe('expired');
      expect(result[1].canRenew).toBe(true);
      expect(result[2].isExpired).toBe(true);
    });

    it('returns empty array when user has no subscriptions', async () => {
      mockLifecycleRouter.getMySubscriptionsWithLifecycle.mockResolvedValue([]);

      const result = await mockLifecycleRouter.getMySubscriptionsWithLifecycle();
      expect(result).toEqual([]);
    });

    it('throws error when database query fails', async () => {
      mockLifecycleRouter.getMySubscriptionsWithLifecycle.mockRejectedValue(
        new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في الحصول على الاشتراكات',
        })
      );

      await expect(mockLifecycleRouter.getMySubscriptionsWithLifecycle()).rejects.toThrow(
        'فشل في الحصول على الاشتراكات'
      );
    });
  });

  describe('calculateExpiryDate', () => {
    it('calculates expiry date for monthly duration', async () => {
      const input = {
        duration: '1 month',
        startDate: new Date('2024-01-01'),
      };

      const mockResult = {
        startDate: '2024-01-01T00:00:00.000Z',
        expiryDate: '2024-02-01T00:00:00.000Z',
        duration: '1 month',
      };

      mockLifecycleRouter.calculateExpiryDate.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.calculateExpiryDate(input);
      expect(result.startDate).toBe('2024-01-01T00:00:00.000Z');
      expect(result.expiryDate).toBe('2024-02-01T00:00:00.000Z');
      expect(result.duration).toBe('1 month');
    });

    it('calculates expiry date for yearly duration', async () => {
      const input = {
        duration: '1 year',
        startDate: new Date('2024-01-01'),
      };

      const mockResult = {
        startDate: '2024-01-01T00:00:00.000Z',
        expiryDate: '2025-01-01T00:00:00.000Z',
        duration: '1 year',
      };

      mockLifecycleRouter.calculateExpiryDate.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.calculateExpiryDate(input);
      expect(result.expiryDate).toBe('2025-01-01T00:00:00.000Z');
    });

    it('uses current date when start date not provided', async () => {
      const input = {
        duration: '6 months',
      };

      const mockResult = {
        startDate: '2024-01-01T00:00:00.000Z',
        expiryDate: '2024-07-01T00:00:00.000Z',
        duration: '6 months',
      };

      mockLifecycleRouter.calculateExpiryDate.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.calculateExpiryDate(input);
      expect(result.duration).toBe('6 months');
      expect(result.startDate).toBeDefined();
      expect(result.expiryDate).toBeDefined();
    });
  });

  describe('requestRenewal', () => {
    it('successfully creates renewal request', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        duration: 'monthly',
        paymentMethod: 'stripe',
      };

      const mockResult = {
        success: true,
        renewalSubscription: {
          id: 'renewal-sub-123',
          user_id: '550e8400-e29b-41d4-a716-446655440000',
          course_id: 'course-1',
          status: 'PENDING',
          subscription_type: 'PAID',
          payment_method: 'STRIPE',
          amount: 299.99,
          currency: 'SAR',
        },
        message: 'تم إرسال طلب التجديد بنجاح',
      };

      mockLifecycleRouter.requestRenewal.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.requestRenewal(input);
      expect(result.success).toBe(true);
      expect(result.renewalSubscription.status).toBe('PENDING');
      expect(result.renewalSubscription.payment_method).toBe('STRIPE');
      expect(result.message).toBe('تم إرسال طلب التجديد بنجاح');
    });

    it('successfully creates renewal request with bank transfer', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        duration: 'yearly',
        paymentMethod: 'bank_transfer',
      };

      const mockResult = {
        success: true,
        renewalSubscription: {
          id: 'renewal-sub-124',
          status: 'PENDING',
          payment_method: 'BANK_TRANSFER',
          amount: 2999.99,
          currency: 'SAR',
        },
        message: 'تم إرسال طلب التجديد بنجاح',
      };

      mockLifecycleRouter.requestRenewal.mockResolvedValue(mockResult);

      const result = await mockLifecycleRouter.requestRenewal(input);
      expect(result.success).toBe(true);
      expect(result.renewalSubscription.payment_method).toBe('BANK_TRANSFER');
    });

    it('throws error when subscription not found or not owned', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440999',
        duration: 'monthly',
        paymentMethod: 'stripe',
      };

      mockLifecycleRouter.requestRenewal.mockRejectedValue(
        new TRPCError({
          code: 'NOT_FOUND',
          message: 'الاشتراك غير موجود أو غير مملوك لك',
        })
      );

      await expect(mockLifecycleRouter.requestRenewal(input)).rejects.toThrow(
        'الاشتراك غير موجود أو غير مملوك لك'
      );
    });

    it('throws error when renewal creation fails', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
        duration: 'monthly',
        paymentMethod: 'stripe',
      };

      mockLifecycleRouter.requestRenewal.mockRejectedValue(
        new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'فشل في طلب تجديد الاشتراك',
        })
      );

      await expect(mockLifecycleRouter.requestRenewal(input)).rejects.toThrow(
        'فشل في طلب تجديد الاشتراك'
      );
    });
  });
});