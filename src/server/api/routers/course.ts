import { z } from 'zod';
import { TRPCError } from '@trpc/server';

import {
  adminProcedure,
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from '@/server/api/trpc';

export const courseRouter = createTRPCRouter({
  // Public endpoints (Guest access)
  getPublicCourses: publicProcedure
    .input(
      z.object({
        categoryId: z.string().optional(),
        organizationId: z.string().optional(),
        search: z.string().optional(),
        sortBy: z.enum(['newest', 'popular', 'rating']).optional().default('newest'),
        limit: z.number().optional().default(12),
        cursor: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { categoryId, organizationId, search, sortBy, limit, cursor } = input;

      // Build where clause
      const where: Record<string, unknown> = {
        isPublic: true,
        isApproved: true,
      };

      if (categoryId) {
        where.categoryId = categoryId;
      }

      if (organizationId) {
        where.organizationId = organizationId;
      }

      if (search) {
        where.OR = [
          {
            title: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            description: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ];
      }

      // Build orderBy
      let orderBy: Record<string, string> = { createdAt: 'desc' }; // default newest
      if (sortBy === 'popular') {
        orderBy = { enrollmentCount: 'desc' };
      } else if (sortBy === 'rating') {
        orderBy = { averageRating: 'desc' };
      }

      // Get courses with pagination
      const courses = await ctx.db.course.findMany({
        where,
        orderBy,
        take: limit + 1, // Take one extra to determine if there's a next page
        cursor: cursor ? { id: cursor } : undefined,
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              nameTranslations: true,
              logo: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              nameTranslations: true,
            },
          },
        },
      });

      let nextCursor: typeof cursor | undefined = undefined;
      if (courses.length > limit) {
        const nextItem = courses.pop();
        nextCursor = nextItem!.id;
      }

      // Get total count
      const totalCount = await ctx.db.course.count({ where });

      return {
        courses,
        nextCursor,
        totalCount,
      };
    }),

  getPublicCourseById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const course = await ctx.db.course.findFirst({
        where: {
          id: input.id,
          isPublic: true,
          isApproved: true,
        },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              nameTranslations: true,
              logo: true,
              contactEmail: true,
              website: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              nameTranslations: true,
              icon: true,
              color: true,
            },
          },
          modules: {
            where: { isPublished: true },
            include: {
              lessons: {
                where: {
                  OR: [
                    { isPreview: true },
                    { isPublished: true },
                  ],
                },
                select: {
                  id: true,
                  title: true,
                  titleTranslations: true,
                  displayOrder: true,
                  isPreview: true,
                  estimatedDuration: true,
                },
                orderBy: { displayOrder: 'asc' },
              },
            },
            orderBy: { displayOrder: 'asc' },
          },
          reviews: {
            where: { status: 'APPROVED' },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  avatar: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
            take: 5, // Latest 5 reviews
          },
        },
      });

      if (!course) {
        throw new Error('Course not found');
      }

      // Check if user can enroll (guest users can always attempt enrollment)
      const canEnroll = true;

      // Get preview lessons
      const previewLessons = course.modules
        .flatMap(module => module.lessons.filter(lesson => lesson.isPreview))
        .slice(0, 3); // First 3 preview lessons

      return {
        course: {
          ...course,
          modules: course.modules.map(module => ({
            ...module,
            lessons: module.lessons,
          })),
        },
        canEnroll,
        previewLessons,
      };
    }),

  getFeaturedCourses: publicProcedure
    .input(z.object({ limit: z.number().optional().default(6) }))
    .query(async ({ ctx, input }) => {
      const courses = await ctx.db.course.findMany({
        where: {
          isPublic: true,
          isApproved: true,
          isFeatured: true,
        },
        orderBy: { createdAt: 'desc' },
        take: input.limit,
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              nameTranslations: true,
              logo: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              nameTranslations: true,
              icon: true,
              color: true,
            },
          },
        },
      });

      return { courses };
    }),

  getCoursesByCategory: publicProcedure
    .input(z.object({ 
      categoryId: z.string(),
      limit: z.number().optional().default(8),
    }))
    .query(async ({ ctx, input }) => {
      const [courses, category] = await Promise.all([
        ctx.db.course.findMany({
          where: {
            categoryId: input.categoryId,
            isPublic: true,
            isApproved: true,
          },
          orderBy: { createdAt: 'desc' },
          take: input.limit,
          include: {
            organization: {
              select: {
                id: true,
                name: true,
                nameTranslations: true,
                logo: true,
              },
            },
          },
        }),
        ctx.db.category.findUnique({
          where: { id: input.categoryId },
          select: {
            id: true,
            name: true,
            nameTranslations: true,
            icon: true,
            color: true,
          },
        }),
      ]);

      if (!category) {
        throw new Error('Category not found');
      }

      return { courses, category };
    }),

  // Protected endpoints
  getEnrolledCourses: protectedProcedure
    .input(z.object({ 
      status: z.enum(['active', 'completed']).optional(),
    }))
    .query(async ({ ctx, input }) => {
      const where: Record<string, unknown> = {
        userId: ctx.userId!,
        status: 'ACTIVE',
      };

      const subscriptions = await ctx.db.subscription.findMany({
        where,
        include: {
          course: {
            include: {
              organization: {
                select: {
                  id: true,
                  name: true,
                  nameTranslations: true,
                  logo: true,
                },
              },
              category: {
                select: {
                  id: true,
                  name: true,
                  nameTranslations: true,
                  icon: true,
                  color: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      const courses = subscriptions.map(sub => sub.course);

      return { courses };
    }),

  getCourseProgress: protectedProcedure
    .input(z.object({ courseId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Check if user has access to this course
      const subscription = await ctx.db.subscription.findFirst({
        where: {
          userId: ctx.userId!,
          courseId: input.courseId,
          status: 'ACTIVE',
        },
      });

      if (!subscription) {
        throw new Error('Access denied: No active subscription for this course');
      }

      // Get course with modules and lessons
      const course = await ctx.db.course.findUnique({
        where: { id: input.courseId },
        include: {
          modules: {
            where: { isPublished: true },
            include: {
              lessons: {
                where: { isPublished: true },
                select: {
                  id: true,
                  title: true,
                  titleTranslations: true,
                  displayOrder: true,
                  estimatedDuration: true,
                },
                orderBy: { displayOrder: 'asc' },
              },
            },
            orderBy: { displayOrder: 'asc' },
          },
        },
      });

      if (!course) {
        throw new Error('Course not found');
      }

      // TODO: Get user progress (completed lessons)
      // For now, we'll use mock data
      const completedLessons: string[] = [];
      const totalLessons = course.modules.reduce((acc, module) => acc + module.lessons.length, 0);
      const progress = totalLessons > 0 ? (completedLessons.length / totalLessons) * 100 : 0;

      return {
        progress: Math.round(progress),
        completedLessons,
        totalLessons,
        currentModule: course.modules[0] || null,
      };
    }),

  getLessonContent: protectedProcedure
    .input(z.object({ lessonId: z.string() }))
    .query(async ({ ctx, input }) => {
      const lesson = await ctx.db.lesson.findUnique({
        where: { id: input.lessonId },
        include: {
          module: {
            include: {
              course: {
                select: {
                  id: true,
                  title: true,
                  titleTranslations: true,
                },
              },
            },
          },
        },
      });

      if (!lesson) {
        throw new Error('Lesson not found');
      }

      // Check if user has access (either subscribed or it's a preview)
      if (!lesson.isPreview) {
        const subscription = await ctx.db.subscription.findFirst({
          where: {
            userId: ctx.userId!,
            courseId: lesson.module.course.id,
            status: 'ACTIVE',
          },
        });

        if (!subscription) {
          throw new Error('Access denied: No active subscription for this course');
        }
      }

      return { lesson };
    }),

  // Admin endpoints
  createCourse: adminProcedure
    .input(
      z.object({
        title: z.string().min(1),
        titleTranslations: z.record(z.string()).optional(),
        description: z.string().min(1),
        descriptionTranslations: z.record(z.string()).optional(),
        organizationId: z.string(),
        categoryId: z.string().optional(),
        subscriptionType: z.enum(['FREE', 'PAID', 'OFFLINE_PAYMENT']),
        price: z.number().optional(),
        thumbnail: z.string().optional(),
        level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
        estimatedDuration: z.number().optional(),
        instructorName: z.string().optional(),
        instructorBio: z.string().optional(),
        instructorAvatar: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const course = await ctx.db.course.create({
        data: {
          ...input,
          currency: input.subscriptionType === 'PAID' ? 'SAR' : undefined,
          isPublic: false, // Created courses start as private
          isApproved: false, // Require admin approval
          isFeatured: false,
          enrollmentCount: 0,
          reviewCount: 0,
        },
        include: {
          organization: true,
          category: true,
        },
      });

      return { course };
    }),

  updateCourse: adminProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          title: z.string().optional(),
          titleTranslations: z.record(z.string()).optional(),
          description: z.string().optional(),
          descriptionTranslations: z.record(z.string()).optional(),
          organizationId: z.string().optional(),
          categoryId: z.string().optional(),
          subscriptionType: z.enum(['FREE', 'PAID', 'OFFLINE_PAYMENT']).optional(),
          price: z.number().optional(),
          thumbnail: z.string().optional(),
          level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
          estimatedDuration: z.number().optional(),
          instructorName: z.string().optional(),
          instructorBio: z.string().optional(),
          instructorAvatar: z.string().optional(),
          isPublic: z.boolean().optional(),
          isFeatured: z.boolean().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const course = await ctx.db.course.update({
        where: { id: input.id },
        data: input.data,
        include: {
          organization: true,
          category: true,
        },
      });

      return { course };
    }),

  approveCourse: adminProcedure
    .input(z.object({ 
      id: z.string(),
      approved: z.boolean(),
    }))
    .mutation(async ({ ctx, input }) => {
      const course = await ctx.db.course.update({
        where: { id: input.id },
        data: {
          isApproved: input.approved,
          publishedAt: input.approved ? new Date() : null,
        },
      });

      return { course };
    }),

  deleteCourse: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.course.delete({
        where: { id: input.id },
      });

      return { success: true };
    }),

  // Admin bulk operations
  bulkApproveCourses: adminProcedure
    .input(z.object({ 
      courseIds: z.array(z.string()),
      approved: z.boolean(),
    }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.course.updateMany({
        where: { id: { in: input.courseIds } },
        data: {
          isApproved: input.approved,
          publishedAt: input.approved ? new Date() : null,
        },
      });

      return { success: true, count: input.courseIds.length };
    }),

  bulkDeleteCourses: adminProcedure
    .input(z.object({ courseIds: z.array(z.string()) }))
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db.course.deleteMany({
        where: { id: { in: input.courseIds } },
      });

      return { success: true, count: result.count };
    }),

  bulkUpdateCourses: adminProcedure
    .input(z.object({
      courseIds: z.array(z.string()),
      data: z.object({
        categoryId: z.string().optional(),
        organizationId: z.string().optional(),
        isPublic: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
        subscriptionType: z.enum(['FREE', 'PAID', 'OFFLINE_PAYMENT']).optional(),
      }),
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db.course.updateMany({
        where: { id: { in: input.courseIds } },
        data: input.data,
      });

      return { success: true, count: result.count };
    }),

  // Admin course listing with all statuses
  getAllCourses: adminProcedure
    .input(
      z.object({
        search: z.string().optional(),
        status: z.enum(['all', 'pending', 'approved', 'rejected']).optional().default('all'),
        categoryId: z.string().optional(),
        organizationId: z.string().optional(),
        subscriptionType: z.enum(['all', 'FREE', 'PAID', 'OFFLINE_PAYMENT']).optional().default('all'),
        sortBy: z.enum(['newest', 'oldest', 'title', 'enrollments']).optional().default('newest'),
        limit: z.number().optional().default(20),
        cursor: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { search, status, categoryId, organizationId, subscriptionType, sortBy, limit, cursor } = input;

      // Build where clause
      const where: Record<string, unknown> = {};

      if (status !== 'all') {
        if (status === 'pending') {
          where.isApproved = false;
        } else if (status === 'approved') {
          where.isApproved = true;
        } else if (status === 'rejected') {
          where.isApproved = false;
          // Could add a rejectedAt field to differentiate from pending
        }
      }

      if (categoryId) {
        where.categoryId = categoryId;
      }

      if (organizationId) {
        where.organizationId = organizationId;
      }

      if (subscriptionType !== 'all') {
        where.subscriptionType = subscriptionType;
      }

      if (search) {
        where.OR = [
          {
            title: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            description: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            instructorName: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ];
      }

      // Build orderBy
      let orderBy: Record<string, string> = { createdAt: 'desc' }; // default newest
      if (sortBy === 'oldest') {
        orderBy = { createdAt: 'asc' };
      } else if (sortBy === 'title') {
        orderBy = { title: 'asc' };
      } else if (sortBy === 'enrollments') {
        orderBy = { enrollmentCount: 'desc' };
      }

      // Get courses with pagination
      const courses = await ctx.db.course.findMany({
        where,
        orderBy,
        take: limit + 1, // Take one extra to determine if there's a next page
        cursor: cursor ? { id: cursor } : undefined,
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              nameTranslations: true,
              logo: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              nameTranslations: true,
              icon: true,
              color: true,
            },
          },
          _count: {
            select: {
              subscriptions: true,
              modules: true,
              reviews: true,
            },
          },
        },
      });

      let nextCursor: typeof cursor | undefined = undefined;
      if (courses.length > limit) {
        const nextItem = courses.pop();
        nextCursor = nextItem!.id;
      }

      // Get counts for different statuses
      const [totalCount, pendingCount, approvedCount] = await Promise.all([
        ctx.db.course.count({ where: {} }),
        ctx.db.course.count({ where: { isApproved: false } }),
        ctx.db.course.count({ where: { isApproved: true } }),
      ]);

      return {
        courses,
        nextCursor,
        totalCount,
        pendingCount,
        approvedCount,
      };
    }),

  // Get course statistics for admin dashboard
  getCourseStats: adminProcedure
    .query(async ({ ctx }) => {
      const [
        totalCourses,
        pendingCourses,
        approvedCourses,
        featuredCourses,
        freeCourses,
        paidCourses,
        totalEnrollments,
        recentCourses,
      ] = await Promise.all([
        ctx.db.course.count(),
        ctx.db.course.count({ where: { isApproved: false } }),
        ctx.db.course.count({ where: { isApproved: true } }),
        ctx.db.course.count({ where: { isFeatured: true } }),
        ctx.db.course.count({ where: { subscriptionType: 'FREE' } }),
        ctx.db.course.count({ where: { subscriptionType: { in: ['PAID', 'OFFLINE_PAYMENT'] } } }),
        ctx.db.subscription.count({ where: { status: 'ACTIVE' } }),
        ctx.db.course.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            organization: {
              select: {
                name: true,
                nameTranslations: true,
              },
            },
          },
        }),
      ]);

      return {
        totalCourses,
        pendingCourses,
        approvedCourses,
        featuredCourses,
        freeCourses,
        paidCourses,
        totalEnrollments,
        recentCourses,
      };
    }),

  // Module management endpoints
  createModule: adminProcedure
    .input(
      z.object({
        courseId: z.string(),
        title: z.string().min(1),
        titleTranslations: z.record(z.string()).optional(),
        description: z.string().optional(),
        descriptionTranslations: z.record(z.string()).optional(),
        displayOrder: z.number().int().min(0),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const module = await ctx.db.module.create({
        data: input,
      });

      return { module };
    }),

  updateModule: adminProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          title: z.string().optional(),
          titleTranslations: z.record(z.string()).optional(),
          description: z.string().optional(),
          descriptionTranslations: z.record(z.string()).optional(),
          displayOrder: z.number().int().min(0).optional(),
          isPublished: z.boolean().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const module = await ctx.db.module.update({
        where: { id: input.id },
        data: input.data,
      });

      return { module };
    }),

  deleteModule: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.module.delete({
        where: { id: input.id },
      });

      return { success: true };
    }),

  // Lesson management endpoints
  createLesson: adminProcedure
    .input(
      z.object({
        moduleId: z.string(),
        title: z.string().min(1),
        titleTranslations: z.record(z.string()).optional(),
        content: z.string().optional(),
        contentTranslations: z.record(z.string()).optional(),
        videoUrl: z.string().optional(),
        videoDuration: z.number().optional(),
        attachments: z.array(z.string()).optional(), // File URLs
        displayOrder: z.number().int().min(0),
        isPreview: z.boolean().optional().default(false),
        estimatedDuration: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const lesson = await ctx.db.lesson.create({
        data: {
          ...input,
          attachments: input.attachments || [],
        },
      });

      return { lesson };
    }),

  updateLesson: adminProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          title: z.string().optional(),
          titleTranslations: z.record(z.string()).optional(),
          content: z.string().optional(),
          contentTranslations: z.record(z.string()).optional(),
          videoUrl: z.string().optional(),
          videoDuration: z.number().optional(),
          attachments: z.array(z.string()).optional(),
          displayOrder: z.number().int().min(0).optional(),
          isPreview: z.boolean().optional(),
          isPublished: z.boolean().optional(),
          estimatedDuration: z.number().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const lesson = await ctx.db.lesson.update({
        where: { id: input.id },
        data: input.data,
      });

      return { lesson };
    }),

  deleteLesson: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.lesson.delete({
        where: { id: input.id },
      });

      return { success: true };
    }),

  // Course content management
  getCourseContent: adminProcedure
    .input(z.object({ courseId: z.string() }))
    .query(async ({ ctx, input }) => {
      const course = await ctx.db.course.findUnique({
        where: { id: input.courseId },
        include: {
          modules: {
            orderBy: { displayOrder: 'asc' },
            include: {
              lessons: {
                orderBy: { displayOrder: 'asc' },
              },
            },
          },
        },
      });

      if (!course) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Course not found',
        });
      }

      return { course };
    }),

  // Bulk lesson operations
  addLessonAttachment: adminProcedure
    .input(
      z.object({
        lessonId: z.string(),
        fileUrl: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const lesson = await ctx.db.lesson.findUnique({
        where: { id: input.lessonId },
      });

      if (!lesson) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Lesson not found',
        });
      }

      const currentAttachments = Array.isArray(lesson.attachments) ? lesson.attachments : [];
      const updatedAttachments = [...currentAttachments, input.fileUrl];

      const updatedLesson = await ctx.db.lesson.update({
        where: { id: input.lessonId },
        data: {
          attachments: updatedAttachments,
        },
      });

      return { lesson: updatedLesson };
    }),

  removeLessonAttachment: adminProcedure
    .input(
      z.object({
        lessonId: z.string(),
        fileUrl: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const lesson = await ctx.db.lesson.findUnique({
        where: { id: input.lessonId },
      });

      if (!lesson) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Lesson not found',
        });
      }

      const currentAttachments = Array.isArray(lesson.attachments) ? lesson.attachments : [];
      const updatedAttachments = currentAttachments.filter(url => url !== input.fileUrl);

      const updatedLesson = await ctx.db.lesson.update({
        where: { id: input.lessonId },
        data: {
          attachments: updatedAttachments,
        },
      });

      return { lesson: updatedLesson };
    }),

  // Reorder modules and lessons
  reorderModules: adminProcedure
    .input(
      z.object({
        courseId: z.string(),
        moduleOrders: z.array(
          z.object({
            id: z.string(),
            displayOrder: z.number(),
          })
        ),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.$transaction(
        input.moduleOrders.map(({ id, displayOrder }) =>
          ctx.db.module.update({
            where: { id },
            data: { displayOrder },
          })
        )
      );

      return { success: true };
    }),

  reorderLessons: adminProcedure
    .input(
      z.object({
        moduleId: z.string(),
        lessonOrders: z.array(
          z.object({
            id: z.string(),
            displayOrder: z.number(),
          })
        ),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.$transaction(
        input.lessonOrders.map(({ id, displayOrder }) =>
          ctx.db.lesson.update({
            where: { id },
            data: { displayOrder },
          })
        )
      );

      return { success: true };
    }),

  // Course publishing utilities
  publishCourse: adminProcedure
    .input(z.object({ courseId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Check if course has content
      const course = await ctx.db.course.findUnique({
        where: { id: input.courseId },
        include: {
          modules: {
            include: {
              lessons: true,
            },
          },
        },
      });

      if (!course) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Course not found',
        });
      }

      const hasContent = course.modules.some(module => module.lessons.length > 0);
      if (!hasContent) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Course must have at least one lesson before publishing',
        });
      }

      const updatedCourse = await ctx.db.course.update({
        where: { id: input.courseId },
        data: {
          isPublic: true,
          isApproved: true,
          publishedAt: new Date(),
        },
      });

      return { course: updatedCourse };
    }),
});