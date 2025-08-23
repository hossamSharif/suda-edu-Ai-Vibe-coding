import { z } from 'zod';

import {
  adminProcedure,
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from '@/server/api/trpc';

export const userRouter = createTRPCRouter({
  // Public procedures
  register: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        name: z.string().min(1),
        password: z.string().min(6),
        language: z.enum(['AR', 'EN', 'ES', 'FR']).optional().default('AR'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Check if user already exists
      const existingUser = await ctx.db.user.findUnique({
        where: { email: input.email },
      });

      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // TODO: Hash password with bcrypt
      // For now, we'll store plain text (NOT for production)
      // const hashedPassword = input.password; // This should be bcrypt.hash(input.password, 12)

      // Create user
      const user = await ctx.db.user.create({
        data: {
          email: input.email,
          name: input.name,
          language: input.language,
          isRTL: input.language === 'AR',
          role: 'USER',
          isVerified: false,
          notificationsEnabled: true,
          emailNotifications: true,
        },
        select: {
          id: true,
          email: true,
          name: true,
          language: true,
          isRTL: true,
          role: true,
          isVerified: true,
          avatar: true,
          createdAt: true,
        },
      });

      // TODO: Create session/JWT token
      const session = { userId: user.id, token: 'mock-token' };

      return { user, session };
    }),

  login: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Find user
      const user = await ctx.db.user.findUnique({
        where: { email: input.email },
        select: {
          id: true,
          email: true,
          name: true,
          language: true,
          isRTL: true,
          role: true,
          isVerified: true,
          avatar: true,
          createdAt: true,
        },
      });

      if (!user) {
        throw new Error('Invalid email or password');
      }

      // TODO: Compare password with bcrypt
      // For now, we'll skip password validation (NOT for production)
      
      // TODO: Create session/JWT token
      const session = { userId: user.id, token: 'mock-token' };

      return { user, session };
    }),

  // Protected procedures
  getProfile: protectedProcedure
    .query(async ({ ctx }) => {
      const user = await ctx.db.user.findUnique({
        where: { id: ctx.userId },
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          bio: true,
          language: true,
          isRTL: true,
          role: true,
          isVerified: true,
          notificationsEnabled: true,
          emailNotifications: true,
          learningPreferences: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        throw new Error('User not found');
      }

      return { user };
    }),

  updateProfile: protectedProcedure
    .input(
      z.object({
        name: z.string().optional(),
        avatar: z.string().optional(),
        bio: z.string().optional(),
        language: z.enum(['AR', 'EN', 'ES', 'FR']).optional(),
        notificationsEnabled: z.boolean().optional(),
        emailNotifications: z.boolean().optional(),
        learningPreferences: z.record(z.any()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const updateData: Record<string, unknown> = { ...input };
      
      // Update isRTL based on language
      if (input.language) {
        updateData.isRTL = input.language === 'AR';
      }

      const user = await ctx.db.user.update({
        where: { id: ctx.userId },
        data: updateData,
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          bio: true,
          language: true,
          isRTL: true,
          role: true,
          isVerified: true,
          notificationsEnabled: true,
          emailNotifications: true,
          learningPreferences: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return { user };
    }),

  changePassword: protectedProcedure
    .input(
      z.object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(6),
      })
    )
    .mutation(async () => {
      // TODO: Implement password change with bcrypt
      // For now, we'll just return success (NOT for production)
      
      return { success: true };
    }),

  // Dashboard stats
  getDashboardStats: protectedProcedure
    .query(async ({ ctx }) => {
      const userId = ctx.userId!;

      // Get user's subscriptions
      const activeSubscriptions = await ctx.db.subscription.count({
        where: {
          userId,
          status: 'ACTIVE',
        },
      });

      // Get completed examinations
      const completedExaminations = await ctx.db.examinationSubmission.count({
        where: {
          userId,
          status: 'EVALUATION_COMPLETE',
        },
      });

      // Get certificates
      const certificates = await ctx.db.certificate.count({
        where: {
          userId,
          isRevoked: false,
        },
      });

      // TODO: Calculate learning streak and hours spent
      const learningStreak = 0; // Mock data
      const hoursSpent = 0; // Mock data

      return {
        activeCourses: activeSubscriptions,
        completedExaminations,
        certificates,
        learningStreak,
        hoursSpent,
      };
    }),

  // Admin procedures
  getAllUsers: adminProcedure
    .input(
      z.object({
        role: z.enum(['USER', 'ADMIN', 'ORGANIZATION_ADMIN']).optional(),
        isVerified: z.boolean().optional(),
        limit: z.number().optional().default(20),
        cursor: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { role, isVerified, limit, cursor } = input;

      const where: Record<string, unknown> = {};
      if (role) where.role = role;
      if (isVerified !== undefined) where.isVerified = isVerified;

      const users = await ctx.db.user.findMany({
        where,
        take: limit + 1,
        cursor: cursor ? { id: cursor } : undefined,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          role: true,
          language: true,
          isVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      let nextCursor: typeof cursor | undefined = undefined;
      if (users.length > limit) {
        const nextItem = users.pop();
        nextCursor = nextItem!.id;
      }

      return { users, nextCursor };
    }),

  updateUserRole: adminProcedure
    .input(
      z.object({
        userId: z.string(),
        role: z.enum(['USER', 'ADMIN', 'ORGANIZATION_ADMIN']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.update({
        where: { id: input.userId },
        data: { role: input.role },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return { user };
    }),

  verifyUser: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.update({
        where: { id: input.userId },
        data: { isVerified: true },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return { user };
    }),

  deleteUser: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // TODO: Handle cascading deletes properly
      await ctx.db.user.delete({
        where: { id: input.userId },
      });

      return { success: true };
    }),
});