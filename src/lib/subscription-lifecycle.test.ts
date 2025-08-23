import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { addDays, addMonths, addYears } from 'date-fns';

// Create mock functions
const mockQuery = {
  select: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),  
  single: jest.fn(),
  update: jest.fn().mockReturnThis(),
  insert: jest.fn(),
  gte: jest.fn().mockReturnThis(),
  lte: jest.fn().mockReturnThis(),
  is: jest.fn().mockReturnThis(),
  lt: jest.fn().mockReturnThis(),
  order: jest.fn().mockReturnThis(),
};

const mockSupabase = {
  from: jest.fn().mockReturnValue(mockQuery),
};

// Mock email functions
const mockEmailFunctions = {
  sendSubscriptionExpiryWarning: jest.fn().mockResolvedValue({}),
  sendSubscriptionExpired: jest.fn().mockResolvedValue({}),
  sendSubscriptionRenewed: jest.fn().mockResolvedValue({}),
};

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockReturnValue(mockSupabase),
}));

jest.mock('@/lib/email-lifecycle', () => mockEmailFunctions);

describe('Subscription Lifecycle Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset all query builder mocks to chain properly
    mockQuery.select.mockReturnThis();
    mockQuery.eq.mockReturnThis();
    mockQuery.update.mockReturnThis();
    mockQuery.gte.mockReturnThis(); 
    mockQuery.lte.mockReturnThis();
    mockQuery.is.mockReturnThis();
    mockQuery.lt.mockReturnThis();
    mockQuery.order.mockReturnThis();
    
    // Set up environment variables
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
  });

  describe('calculateExpiryDate', () => {
    it('should calculate monthly expiry correctly', async () => {
      const { calculateExpiryDate } = await import('./subscription-lifecycle');
      const startDate = new Date('2024-01-01');
      const result = await calculateExpiryDate(startDate, 'monthly');
      
      expect(result).toEqual(addMonths(startDate, 1));
    });

    it('should calculate yearly expiry correctly', async () => {
      const { calculateExpiryDate } = await import('./subscription-lifecycle');
      const startDate = new Date('2024-01-01');
      const result = await calculateExpiryDate(startDate, 'yearly');
      
      expect(result).toEqual(addYears(startDate, 1));
    });

    it('should handle lifetime subscriptions', async () => {
      const { calculateExpiryDate } = await import('./subscription-lifecycle');
      const startDate = new Date('2024-01-01');
      const result = await calculateExpiryDate(startDate, 'lifetime');
      
      expect(result).toEqual(addYears(startDate, 100));
    });

    it('should default to monthly for unknown duration', async () => {
      const { calculateExpiryDate } = await import('./subscription-lifecycle');
      const startDate = new Date('2024-01-01');
      const result = await calculateExpiryDate(startDate, 'unknown');
      
      expect(result).toEqual(addMonths(startDate, 1));
    });
  });

  describe('extendSubscription', () => {
    it('should extend subscription by month successfully', async () => {
      const mockSubscription = {
        id: 'sub-123',
        access_expires_at: '2024-01-01T00:00:00.000Z',
        user_id: 'user-123',
        course_id: 'course-123',
      };

      mockQuery.single.mockResolvedValueOnce({
        data: mockSubscription,
        error: null,
      });

      mockQuery.single.mockResolvedValueOnce({
        data: {
          ...mockSubscription,
          access_expires_at: addMonths(new Date(mockSubscription.access_expires_at), 1).toISOString(),
        },
        error: null,
      });

      mockQuery.insert.mockResolvedValueOnce({ data: {}, error: null });

      const { extendSubscription } = await import('./subscription-lifecycle');
      const result = await extendSubscription('sub-123', 'month', 'Admin extension');

      expect(result).toBeDefined();
      expect(mockSupabase.from).toHaveBeenCalledWith('subscriptions');
    });

    it('should extend subscription by year successfully', async () => {
      const mockSubscription = {
        id: 'sub-123',
        access_expires_at: '2024-01-01T00:00:00.000Z',
        user_id: 'user-123',
        course_id: 'course-123',
      };

      mockSupabase.from().single.mockResolvedValueOnce({
        data: mockSubscription,
        error: null,
      });

      mockSupabase.from().single.mockResolvedValueOnce({
        data: {
          ...mockSubscription,
          access_expires_at: addYears(new Date(mockSubscription.access_expires_at), 1).toISOString(),
        },
        error: null,
      });

      mockSupabase.from().insert.mockResolvedValueOnce({ data: {}, error: null });

      const { extendSubscription } = await import('./subscription-lifecycle');
      const result = await extendSubscription('sub-123', 'year', 'Annual extension');

      expect(result).toBeDefined();
    });

    it('should handle subscription not found error', async () => {
      mockSupabase.from().single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Not found' },
      });

      const { extendSubscription } = await import('./subscription-lifecycle');
      
      await expect(extendSubscription('invalid-id', 'month')).rejects.toThrow('Subscription not found');
    });

    it('should handle database update errors', async () => {
      const mockSubscription = {
        id: 'sub-123',
        access_expires_at: '2024-01-01T00:00:00.000Z',
      };

      mockSupabase.from().single.mockResolvedValueOnce({
        data: mockSubscription,
        error: null,
      });

      mockSupabase.from().single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Update failed' },
      });

      const { extendSubscription } = await import('./subscription-lifecycle');
      
      await expect(extendSubscription('sub-123', 'month')).rejects.toThrow('Update failed');
    });
  });

  describe('cancelSubscription', () => {
    it('should cancel subscription with future expiry', async () => {
      const mockSubscription = {
        id: 'sub-123',
        status: 'ACTIVE',
        access_expires_at: '2024-12-01T00:00:00.000Z',
      };

      mockSupabase.from().single.mockResolvedValueOnce({
        data: mockSubscription,
        error: null,
      });

      mockSupabase.from().single.mockResolvedValueOnce({
        data: { ...mockSubscription, status: 'EXPIRED' },
        error: null,
      });

      mockSupabase.from().insert.mockResolvedValueOnce({ data: {}, error: null });

      const { cancelSubscription } = await import('./subscription-lifecycle');
      const result = await cancelSubscription('sub-123', 'User request', false);

      expect(result).toBeDefined();
      expect(result.status).toBe('EXPIRED');
    });

    it('should cancel subscription immediately when requested', async () => {
      const mockSubscription = {
        id: 'sub-123',
        status: 'ACTIVE',
        access_expires_at: '2024-12-01T00:00:00.000Z',
      };

      mockSupabase.from().single.mockResolvedValueOnce({
        data: mockSubscription,
        error: null,
      });

      mockSupabase.from().single.mockResolvedValueOnce({
        data: { ...mockSubscription, status: 'EXPIRED' },
        error: null,
      });

      mockSupabase.from().insert.mockResolvedValueOnce({ data: {}, error: null });

      const { cancelSubscription } = await import('./subscription-lifecycle');
      const result = await cancelSubscription('sub-123', 'Immediate cancellation', true);

      expect(result).toBeDefined();
    });

    it('should handle subscription not found during cancellation', async () => {
      mockSupabase.from().single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Not found' },
      });

      const { cancelSubscription } = await import('./subscription-lifecycle');
      
      await expect(cancelSubscription('invalid-id', 'Test reason')).rejects.toThrow('Subscription not found');
    });
  });

  describe('renewSubscription', () => {
    it('should renew subscription successfully', async () => {
      const mockSubscription = {
        id: 'sub-123',
        access_expires_at: '2024-01-01T00:00:00.000Z',
        user_profiles: { name: 'John Doe', email: 'john@example.com' },
        courses: { title: 'Test Course' },
      };

      mockSupabase.from().single.mockResolvedValueOnce({
        data: mockSubscription,
        error: null,
      });

      mockSupabase.from().single.mockResolvedValueOnce({
        data: {
          ...mockSubscription,
          status: 'ACTIVE',
          payment_status: 'COMPLETED',
        },
        error: null,
      });

      mockSupabase.from().insert.mockResolvedValueOnce({ data: {}, error: null });
      mockEmailFunctions.sendSubscriptionRenewed.mockResolvedValueOnce({});

      const { renewSubscription } = await import('./subscription-lifecycle');
      const result = await renewSubscription('sub-123', 'monthly', 'pi_test123');

      expect(result).toBeDefined();
      expect(result.status).toBe('ACTIVE');
      expect(mockEmailFunctions.sendSubscriptionRenewed).toHaveBeenCalledWith(result);
    });

    it('should handle email sending failure gracefully', async () => {
      const mockSubscription = {
        id: 'sub-123',
        access_expires_at: '2024-01-01T00:00:00.000Z',
        user_profiles: { name: 'John Doe', email: 'john@example.com' },
        courses: { title: 'Test Course' },
      };

      mockSupabase.from().single.mockResolvedValueOnce({
        data: mockSubscription,
        error: null,
      });

      mockSupabase.from().single.mockResolvedValueOnce({
        data: { ...mockSubscription, status: 'ACTIVE' },
        error: null,
      });

      mockSupabase.from().insert.mockResolvedValueOnce({ data: {}, error: null });
      mockEmailFunctions.sendSubscriptionRenewed.mockRejectedValueOnce(new Error('Email failed'));

      const { renewSubscription } = await import('./subscription-lifecycle');
      const result = await renewSubscription('sub-123', 'yearly');

      expect(result).toBeDefined();
      // Should not throw error despite email failure
    });
  });

  describe('checkExpiringSubscriptions', () => {
    it('should find and process expiring subscriptions', async () => {
      const mockSubscriptions = [
        {
          id: 'sub-1',
          access_expires_at: addDays(new Date(), 7).toISOString(),
          user_profiles: { name: 'User 1', email: 'user1@example.com' },
          courses: { title: 'Course 1' },
        },
        {
          id: 'sub-2', 
          access_expires_at: addDays(new Date(), 1).toISOString(),
          user_profiles: { name: 'User 2', email: 'user2@example.com' },
          courses: { title: 'Course 2' },
        },
      ];

      // Mock early warning query
      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        is: jest.fn().mockResolvedValue({
          data: [mockSubscriptions[0]],
          error: null,
        }),
      });

      // Mock final warning query  
      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        is: jest.fn().mockResolvedValue({
          data: [mockSubscriptions[1]],
          error: null,
        }),
      });

      // Mock update calls
      mockSupabase.from().update.mockResolvedValue({ data: {}, error: null });

      mockEmailFunctions.sendSubscriptionExpiryWarning.mockResolvedValue({});

      const { checkExpiringSubscriptions } = await import('./subscription-lifecycle');
      const warnings = await checkExpiringSubscriptions();

      expect(warnings).toHaveLength(2);
      expect(warnings[0].warningType).toBe('early');
      expect(warnings[1].warningType).toBe('final');
      expect(mockEmailFunctions.sendSubscriptionExpiryWarning).toHaveBeenCalledTimes(2);
    });

    it('should handle database query errors gracefully', async () => {
      mockSupabase.from().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        is: jest.fn().mockResolvedValue({
          data: null,
          error: { message: 'Database error' },
        }),
      });

      const { checkExpiringSubscriptions } = await import('./subscription-lifecycle');
      const warnings = await checkExpiringSubscriptions();

      expect(warnings).toEqual([]);
    });
  });

  describe('expireSubscriptions', () => {
    it('should expire subscriptions that have passed expiry date', async () => {
      const expiredSubscriptions = [
        {
          id: 'sub-1',
          status: 'ACTIVE',
          access_expires_at: '2023-12-01T00:00:00.000Z',
          user_profiles: { name: 'User 1', email: 'user1@example.com' },
          courses: { title: 'Course 1' },
        },
        {
          id: 'sub-2',
          status: 'ACTIVE', 
          access_expires_at: '2023-11-01T00:00:00.000Z',
          user_profiles: { name: 'User 2', email: 'user2@example.com' },
          courses: { title: 'Course 2' },
        },
      ];

      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        lt: jest.fn().mockResolvedValue({
          data: expiredSubscriptions,
          error: null,
        }),
      });

      mockSupabase.from().update.mockResolvedValue({ data: {}, error: null });
      mockSupabase.from().insert.mockResolvedValue({ data: {}, error: null });
      mockEmailFunctions.sendSubscriptionExpired.mockResolvedValue({});

      const { expireSubscriptions } = await import('./subscription-lifecycle');
      const expiredIds = await expireSubscriptions();

      expect(expiredIds).toEqual(['sub-1', 'sub-2']);
      expect(mockEmailFunctions.sendSubscriptionExpired).toHaveBeenCalledTimes(2);
    });

    it('should handle no expired subscriptions', async () => {
      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(), 
        lt: jest.fn().mockResolvedValue({
          data: [],
          error: null,
        }),
      });

      const { expireSubscriptions } = await import('./subscription-lifecycle');
      const expiredIds = await expireSubscriptions();

      expect(expiredIds).toEqual([]);
    });

    it('should continue processing after individual subscription errors', async () => {
      const expiredSubscriptions = [
        {
          id: 'sub-1',
          status: 'ACTIVE',
          access_expires_at: '2023-12-01T00:00:00.000Z',
        },
        {
          id: 'sub-2',
          status: 'ACTIVE',
          access_expires_at: '2023-11-01T00:00:00.000Z',
        },
      ];

      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        lt: jest.fn().mockResolvedValue({
          data: expiredSubscriptions,
          error: null,
        }),
      });

      // First update fails, second succeeds
      mockSupabase.from().update
        .mockResolvedValueOnce({ error: { message: 'Update failed' } })
        .mockResolvedValueOnce({ data: {}, error: null });

      mockSupabase.from().insert.mockResolvedValue({ data: {}, error: null });

      const { expireSubscriptions } = await import('./subscription-lifecycle');
      const expiredIds = await expireSubscriptions();

      expect(expiredIds).toEqual(['sub-2']); // Only the successful one
    });
  });

  describe('getSubscriptionAnalytics', () => {
    it('should calculate subscription analytics correctly', async () => {
      const mockStatusCounts = [
        { status: 'ACTIVE' },
        { status: 'ACTIVE' },
        { status: 'EXPIRED' },
      ];

      const mockRenewals = [
        { id: 'renewal-1' },
        { id: 'renewal-2' },
      ];

      const mockCancellations = [
        { id: 'cancel-1' },
      ];

      // Mock status counts query
      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockResolvedValue({
          data: mockStatusCounts,
          error: null,
        }),
      });

      // Mock renewals query
      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockResolvedValue({
          data: mockRenewals,
          error: null,
        }),
      });

      // Mock cancellations query
      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockResolvedValue({
          data: mockCancellations,
          error: null,
        }),
      });

      const { getSubscriptionAnalytics } = await import('./subscription-lifecycle');
      const analytics = await getSubscriptionAnalytics();

      expect(analytics.totalSubscriptions).toBe(3);
      expect(analytics.statusBreakdown).toEqual({ ACTIVE: 2, EXPIRED: 1 });
      expect(analytics.renewalCount).toBe(2);
      expect(analytics.cancellationCount).toBe(1);
      expect(analytics.renewalRate).toBe((2 / 3) * 100);
      expect(analytics.cancellationRate).toBe((1 / 3) * 100);
    });

    it('should handle empty analytics data', async () => {
      // Mock empty responses
      mockSupabase.from().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockResolvedValue({
          data: [],
          error: null,
        }),
      });

      const { getSubscriptionAnalytics } = await import('./subscription-lifecycle');
      const analytics = await getSubscriptionAnalytics();

      expect(analytics.totalSubscriptions).toBe(0);
      expect(analytics.statusBreakdown).toEqual({});
      expect(analytics.renewalRate).toBe(0);
      expect(analytics.cancellationRate).toBe(0);
    });
  });

  describe('getSubscriptionHistory', () => {
    it('should retrieve subscription activity history', async () => {
      const mockActivities = [
        {
          id: 'activity-1',
          subscription_id: 'sub-123',
          activity_type: 'renewed',
          details: { duration: 'monthly' },
          created_at: '2024-01-01T00:00:00.000Z',
        },
        {
          id: 'activity-2',
          subscription_id: 'sub-123',
          activity_type: 'extended',
          details: { extensionPeriod: 'month' },
          created_at: '2023-12-01T00:00:00.000Z',
        },
      ];

      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({
          data: mockActivities,
          error: null,
        }),
      });

      const { getSubscriptionHistory } = await import('./subscription-lifecycle');
      const history = await getSubscriptionHistory('sub-123');

      expect(history).toEqual(mockActivities);
      expect(mockSupabase.from().order).toHaveBeenCalledWith('created_at', { ascending: false });
    });

    it('should handle empty subscription history', async () => {
      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({
          data: [],
          error: null,
        }),
      });

      const { getSubscriptionHistory } = await import('./subscription-lifecycle');
      const history = await getSubscriptionHistory('sub-123');

      expect(history).toEqual([]);
    });

    it('should handle database errors in history retrieval', async () => {
      mockSupabase.from().mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({
          data: null,
          error: { message: 'Database error' },
        }),
      });

      const { getSubscriptionHistory } = await import('./subscription-lifecycle');
      
      await expect(getSubscriptionHistory('sub-123')).rejects.toThrow('Database error');
    });
  });
});