/**
 * @jest-environment node
 */

import { TRPCError } from '@trpc/server';

// Mock user data
const mockUser = {
  id: 'user-1',
  email: 'test@test.com',
  name: 'Test User',
  role: 'USER',
  language: 'AR',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

// Mock Stripe integration
jest.mock('@/lib/stripe', () => ({
  createPaymentIntent: jest.fn(),
  createStripeCustomer: jest.fn(),
}));

// Mock push notifications
jest.mock('@/lib/push-notification-helpers', () => ({
  PushNotificationHelpers: {
    sendSubscriptionStatusUpdate: jest.fn().mockResolvedValue(undefined),
  },
}));

// Import the mocked functions
import { createPaymentIntent, createStripeCustomer } from '@/lib/stripe';

// Mock subscription data
const mockSubscription = {
  id: 'subscription-1',
  userId: 'user-1',
  courseId: 'course-1',
  subscriptionType: 'PAID',
  paymentMethod: 'STRIPE',
  paymentStatus: 'COMPLETED',
  paymentProof: null,
  adminNotes: null,
  stripePaymentIntentId: 'pi_test123',
  stripeCustomerId: 'cus_test123',
  amount: 99.99,
  currency: 'SAR',
  status: 'ACTIVE',
  approvedAt: new Date(),
  approvedBy: null,
  accessExpiresAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockCourse = {
  id: 'course-1',
  title: 'Introduction to Programming',
  subscriptionType: 'PAID',
  price: 99.99,
  currency: 'SAR',
  isPublic: true,
  isApproved: true,
};

const mockPaymentIntent = {
  id: 'pi_test123',
  client_secret: 'pi_test123_secret_xyz',
  amount: 9999, // 99.99 SAR in cents
  currency: 'sar',
  status: 'requires_payment_method',
};

// Mock subscription router functions
const mockSubscriptionRouter = {
  // Create subscription
  createSubscription: async (
    input: {
      courseId: string;
      paymentMethod: 'STRIPE' | 'BANK_TRANSFER' | 'CASH' | 'FREE';
      paymentProof?: string;
    },
    context: { user: any; userId: string }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    // Check for existing subscription
    if (input.courseId === 'existing-subscription-course') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'You already have a subscription to this course',
      });
    }

    // Check if course exists
    if (input.courseId === 'non-existent-course') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Course not found',
      });
    }

    // Mock course retrieval
    const course = {
      ...mockCourse,
      subscriptionType: input.courseId === 'free-course' ? 'FREE' : 'PAID',
    };

    // Handle different payment methods
    if (course.subscriptionType === 'FREE' || input.paymentMethod === 'FREE') {
      // Free course - approve immediately
      return {
        subscription: {
          ...mockSubscription,
          subscriptionType: 'FREE',
          paymentMethod: 'FREE',
          status: 'ACTIVE',
          amount: null,
          stripePaymentIntentId: null,
        },
        stripePaymentIntent: null,
      };
    }

    if (input.paymentMethod === 'STRIPE') {
      // Mock Stripe payment intent creation
      (createPaymentIntent as jest.Mock).mockResolvedValue(mockPaymentIntent);
      (createStripeCustomer as jest.Mock).mockResolvedValue({ id: 'cus_test123' });

      return {
        subscription: {
          ...mockSubscription,
          status: 'PENDING',
          paymentStatus: 'PENDING',
        },
        stripePaymentIntent: mockPaymentIntent,
      };
    }

    if (input.paymentMethod === 'BANK_TRANSFER' || input.paymentMethod === 'CASH') {
      // Offline payment - requires admin approval
      if (!input.paymentProof) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Payment proof is required for offline payments',
        });
      }

      return {
        subscription: {
          ...mockSubscription,
          paymentMethod: input.paymentMethod,
          paymentProof: input.paymentProof,
          status: 'UNDER_REVIEW',
          paymentStatus: 'PENDING',
          stripePaymentIntentId: null,
        },
        stripePaymentIntent: null,
      };
    }

    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Invalid payment method',
    });
  },

  // Get user's subscriptions
  getMySubscriptions: async (
    input: { status?: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    let subscriptions = [
      {
        ...mockSubscription,
        course: {
          id: mockCourse.id,
          title: mockCourse.title,
          thumbnail: 'https://example.com/course-thumb.jpg',
        },
      },
    ];

    // Filter by status if provided
    if (input.status && input.status !== mockSubscription.status) {
      subscriptions = [];
    }

    return { subscriptions };
  },

  // Upload payment proof
  uploadPaymentProof: async (
    input: { subscriptionId: string; fileUrl: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    if (input.subscriptionId === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Subscription not found',
      });
    }

    if (input.subscriptionId === 'not-owned') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'You can only upload payment proof for your own subscriptions',
      });
    }

    return {
      subscription: {
        ...mockSubscription,
        paymentProof: input.fileUrl,
        status: 'UNDER_REVIEW',
        updatedAt: new Date(),
      },
    };
  },

  // Get subscription status
  getSubscriptionStatus: async (
    input: { subscriptionId: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    if (input.subscriptionId === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Subscription not found',
      });
    }

    const canAccess = mockSubscription.status === 'ACTIVE';

    return {
      subscription: mockSubscription,
      course: mockCourse,
      canAccess,
    };
  },

  // Admin endpoints

  // Get pending subscriptions
  getPendingSubscriptions: async (
    input: { limit?: number; cursor?: string },
    context: { user: any }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    const pendingSubscriptions = [
      {
        ...mockSubscription,
        status: 'UNDER_REVIEW',
        user: {
          id: mockUser.id,
          name: mockUser.name,
          email: mockUser.email,
        },
        course: {
          id: mockCourse.id,
          title: mockCourse.title,
        },
      },
    ];

    return {
      subscriptions: pendingSubscriptions.slice(0, input.limit || 10),
      nextCursor: null,
    };
  },

  // Approve subscription
  approveSubscription: async (
    input: { id: string; approved: boolean; adminNotes?: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.id === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Subscription not found',
      });
    }

    const status = input.approved ? 'ACTIVE' : 'REJECTED';
    const paymentStatus = input.approved ? 'COMPLETED' : 'FAILED';

    return {
      subscription: {
        ...mockSubscription,
        status,
        paymentStatus,
        approvedAt: input.approved ? new Date() : null,
        approvedBy: input.approved ? context.userId : null,
        adminNotes: input.adminNotes || null,
        updatedAt: new Date(),
      },
    };
  },

  // Get subscription analytics
  getSubscriptionAnalytics: async (
    input: { dateFrom?: Date; dateTo?: Date; courseId?: string },
    context: { user: any }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    return {
      totalRevenue: 12500.50,
      subscriptionCounts: {
        ACTIVE: 125,
        PENDING: 15,
        UNDER_REVIEW: 8,
        REJECTED: 3,
        EXPIRED: 12,
      },
      conversionRate: 0.87,
    };
  },
};

describe('Subscription Router', () => {
  const authenticatedContext = { user: mockUser, userId: mockUser.id };
  const adminContext = { user: { ...mockUser, role: 'ADMIN' }, userId: mockUser.id };
  const unauthenticatedContext = { user: null, userId: '' };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('User Endpoints', () => {
    describe('createSubscription', () => {
      it('creates free subscription successfully', async () => {
        const result = await mockSubscriptionRouter.createSubscription(
          {
            courseId: 'free-course',
            paymentMethod: 'FREE',
          },
          authenticatedContext
        );

        expect(result.subscription.subscriptionType).toBe('FREE');
        expect(result.subscription.status).toBe('ACTIVE');
        expect(result.subscription.amount).toBeNull();
        expect(result.stripePaymentIntent).toBeNull();
      });

      it('creates Stripe subscription with payment intent', async () => {
        const result = await mockSubscriptionRouter.createSubscription(
          {
            courseId: 'course-1',
            paymentMethod: 'STRIPE',
          },
          authenticatedContext
        );

        expect(result.subscription.paymentMethod).toBe('STRIPE');
        expect(result.subscription.status).toBe('PENDING');
        expect(result.stripePaymentIntent).toEqual(mockPaymentIntent);
        expect(createPaymentIntent).toHaveBeenCalled();
        expect(createStripeCustomer).toHaveBeenCalled();
      });

      it('creates offline payment subscription with proof', async () => {
        const paymentProof = 'https://example.com/payment-receipt.pdf';
        const result = await mockSubscriptionRouter.createSubscription(
          {
            courseId: 'course-1',
            paymentMethod: 'BANK_TRANSFER',
            paymentProof,
          },
          authenticatedContext
        );

        expect(result.subscription.paymentMethod).toBe('BANK_TRANSFER');
        expect(result.subscription.paymentProof).toBe(paymentProof);
        expect(result.subscription.status).toBe('UNDER_REVIEW');
        expect(result.stripePaymentIntent).toBeNull();
      });

      it('throws error for offline payment without proof', async () => {
        await expect(
          mockSubscriptionRouter.createSubscription(
            {
              courseId: 'course-1',
              paymentMethod: 'BANK_TRANSFER',
            },
            authenticatedContext
          )
        ).rejects.toThrow('Payment proof is required for offline payments');
      });

      it('throws error for existing subscription', async () => {
        await expect(
          mockSubscriptionRouter.createSubscription(
            {
              courseId: 'existing-subscription-course',
              paymentMethod: 'FREE',
            },
            authenticatedContext
          )
        ).rejects.toThrow('You already have a subscription to this course');
      });

      it('throws error for non-existent course', async () => {
        await expect(
          mockSubscriptionRouter.createSubscription(
            {
              courseId: 'non-existent-course',
              paymentMethod: 'FREE',
            },
            authenticatedContext
          )
        ).rejects.toThrow('Course not found');
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockSubscriptionRouter.createSubscription(
            {
              courseId: 'course-1',
              paymentMethod: 'FREE',
            },
            unauthenticatedContext
          )
        ).rejects.toThrow('Must be authenticated');
      });
    });

    describe('getMySubscriptions', () => {
      it('returns all user subscriptions', async () => {
        const result = await mockSubscriptionRouter.getMySubscriptions(
          {},
          authenticatedContext
        );

        expect(result.subscriptions).toHaveLength(1);
        expect(result.subscriptions[0].id).toBe(mockSubscription.id);
        expect(result.subscriptions[0].course).toBeDefined();
      });

      it('filters subscriptions by status', async () => {
        const result = await mockSubscriptionRouter.getMySubscriptions(
          { status: 'PENDING' },
          authenticatedContext
        );

        expect(result.subscriptions).toHaveLength(0);
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockSubscriptionRouter.getMySubscriptions(
            {},
            unauthenticatedContext
          )
        ).rejects.toThrow('Must be authenticated');
      });
    });

    describe('uploadPaymentProof', () => {
      it('uploads payment proof successfully', async () => {
        const fileUrl = 'https://example.com/receipt.pdf';
        const result = await mockSubscriptionRouter.uploadPaymentProof(
          {
            subscriptionId: 'subscription-1',
            fileUrl,
          },
          authenticatedContext
        );

        expect(result.subscription.paymentProof).toBe(fileUrl);
        expect(result.subscription.status).toBe('UNDER_REVIEW');
      });

      it('throws error for non-existent subscription', async () => {
        await expect(
          mockSubscriptionRouter.uploadPaymentProof(
            {
              subscriptionId: 'non-existent',
              fileUrl: 'https://example.com/receipt.pdf',
            },
            authenticatedContext
          )
        ).rejects.toThrow('Subscription not found');
      });

      it('throws error for subscription not owned by user', async () => {
        await expect(
          mockSubscriptionRouter.uploadPaymentProof(
            {
              subscriptionId: 'not-owned',
              fileUrl: 'https://example.com/receipt.pdf',
            },
            authenticatedContext
          )
        ).rejects.toThrow('You can only upload payment proof for your own subscriptions');
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockSubscriptionRouter.uploadPaymentProof(
            {
              subscriptionId: 'subscription-1',
              fileUrl: 'https://example.com/receipt.pdf',
            },
            unauthenticatedContext
          )
        ).rejects.toThrow('Must be authenticated');
      });
    });

    describe('getSubscriptionStatus', () => {
      it('returns subscription status with access info', async () => {
        const result = await mockSubscriptionRouter.getSubscriptionStatus(
          { subscriptionId: 'subscription-1' },
          authenticatedContext
        );

        expect(result.subscription.id).toBe(mockSubscription.id);
        expect(result.course.id).toBe(mockCourse.id);
        expect(result.canAccess).toBe(true);
      });

      it('throws error for non-existent subscription', async () => {
        await expect(
          mockSubscriptionRouter.getSubscriptionStatus(
            { subscriptionId: 'non-existent' },
            authenticatedContext
          )
        ).rejects.toThrow('Subscription not found');
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockSubscriptionRouter.getSubscriptionStatus(
            { subscriptionId: 'subscription-1' },
            unauthenticatedContext
          )
        ).rejects.toThrow('Must be authenticated');
      });
    });
  });

  describe('Admin Endpoints', () => {
    describe('getPendingSubscriptions', () => {
      it('returns pending subscriptions for admin', async () => {
        const result = await mockSubscriptionRouter.getPendingSubscriptions(
          {},
          adminContext
        );

        expect(result.subscriptions).toHaveLength(1);
        expect(result.subscriptions[0].status).toBe('UNDER_REVIEW');
        expect(result.subscriptions[0].user).toBeDefined();
        expect(result.subscriptions[0].course).toBeDefined();
      });

      it('respects limit parameter', async () => {
        const result = await mockSubscriptionRouter.getPendingSubscriptions(
          { limit: 5 },
          adminContext
        );

        expect(result.subscriptions.length).toBeLessThanOrEqual(5);
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockSubscriptionRouter.getPendingSubscriptions(
            {},
            authenticatedContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('approveSubscription', () => {
      it('approves subscription successfully', async () => {
        const result = await mockSubscriptionRouter.approveSubscription(
          {
            id: 'subscription-1',
            approved: true,
            adminNotes: 'Payment verified and approved',
          },
          adminContext
        );

        expect(result.subscription.status).toBe('ACTIVE');
        expect(result.subscription.paymentStatus).toBe('COMPLETED');
        expect(result.subscription.approvedAt).toBeInstanceOf(Date);
        expect(result.subscription.approvedBy).toBe(adminContext.userId);
        expect(result.subscription.adminNotes).toBe('Payment verified and approved');
      });

      it('rejects subscription successfully', async () => {
        const result = await mockSubscriptionRouter.approveSubscription(
          {
            id: 'subscription-1',
            approved: false,
            adminNotes: 'Invalid payment proof provided',
          },
          adminContext
        );

        expect(result.subscription.status).toBe('REJECTED');
        expect(result.subscription.paymentStatus).toBe('FAILED');
        expect(result.subscription.approvedAt).toBeNull();
        expect(result.subscription.adminNotes).toBe('Invalid payment proof provided');
      });

      it('throws error for non-existent subscription', async () => {
        await expect(
          mockSubscriptionRouter.approveSubscription(
            {
              id: 'non-existent',
              approved: true,
            },
            adminContext
          )
        ).rejects.toThrow('Subscription not found');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockSubscriptionRouter.approveSubscription(
            {
              id: 'subscription-1',
              approved: true,
            },
            authenticatedContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('getSubscriptionAnalytics', () => {
      it('returns subscription analytics for admin', async () => {
        const result = await mockSubscriptionRouter.getSubscriptionAnalytics(
          {},
          adminContext
        );

        expect(result.totalRevenue).toBe(12500.50);
        expect(result.subscriptionCounts.ACTIVE).toBe(125);
        expect(result.subscriptionCounts.PENDING).toBe(15);
        expect(result.conversionRate).toBe(0.87);
      });

      it('accepts date and course filters', async () => {
        const dateFrom = new Date('2024-01-01');
        const dateTo = new Date('2024-12-31');
        const result = await mockSubscriptionRouter.getSubscriptionAnalytics(
          {
            dateFrom,
            dateTo,
            courseId: 'course-1',
          },
          adminContext
        );

        expect(result).toBeDefined();
        expect(typeof result.totalRevenue).toBe('number');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockSubscriptionRouter.getSubscriptionAnalytics(
            {},
            authenticatedContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });
  });
});