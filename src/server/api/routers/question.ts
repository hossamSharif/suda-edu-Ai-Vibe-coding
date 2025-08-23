import { z } from 'zod';

import {
  adminProcedure,
  createTRPCRouter,
  protectedProcedure,
} from '@/server/api/trpc';

// Question types enum
const QuestionTypeEnum = z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE', 'ESSAY', 'SHORT_ANSWER']);
const QuestionLevelEnum = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);

// Question option schema for multiple choice questions
const QuestionOptionSchema = z.object({
  id: z.string(),
  text: z.string(),
  textTranslations: z.record(z.string()).optional(),
  isCorrect: z.boolean(),
});

export const questionRouter = createTRPCRouter({
  // Get question bank (admin only)
  getQuestionBank: adminProcedure
    .input(
      z.object({
        search: z.string().optional(),
        type: QuestionTypeEnum.optional(),
        level: QuestionLevelEnum.optional(),
        category: z.string().optional(),
        tags: z.array(z.string()).optional(),
        sortBy: z.enum(['newest', 'oldest', 'usage', 'points']).optional().default('newest'),
        limit: z.number().optional().default(20),
        cursor: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { search, type, level, category, tags, sortBy, limit, cursor } = input;

      // Build where clause
      const where: Record<string, unknown> = {};

      if (type) {
        where.type = type;
      }

      if (level) {
        where.level = level;
      }

      if (category) {
        where.category = category;
      }

      if (tags && tags.length > 0) {
        where.tags = {
          hasEvery: tags,
        };
      }

      if (search) {
        where.OR = [
          {
            questionText: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            tags: {
              hasSome: [search],
            },
          },
        ];
      }

      // Build orderBy
      let orderBy: Record<string, string> = { createdAt: 'desc' }; // default newest
      if (sortBy === 'oldest') {
        orderBy = { createdAt: 'asc' };
      } else if (sortBy === 'usage') {
        orderBy = { usageCount: 'desc' };
      } else if (sortBy === 'points') {
        orderBy = { points: 'desc' };
      }

      // Get questions with pagination
      const questions = await ctx.db.question.findMany({
        where,
        orderBy,
        take: limit + 1, // Take one extra to determine if there's a next page
        cursor: cursor ? { id: cursor } : undefined,
        include: {
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
              course: {
                select: {
                  title: true,
                  titleTranslations: true,
                },
              },
            },
          },
        },
      });

      let nextCursor: typeof cursor | undefined = undefined;
      if (questions.length > limit) {
        const nextItem = questions.pop();
        nextCursor = nextItem!.id;
      }

      // Get total count
      const totalCount = await ctx.db.question.count({ where });

      return {
        questions,
        nextCursor,
        totalCount,
      };
    }),

  // Create a new question
  createQuestion: adminProcedure
    .input(
      z.object({
        type: QuestionTypeEnum,
        questionText: z.string().min(1),
        questionTextTranslations: z.record(z.string()).optional(),
        explanation: z.string().optional(),
        explanationTranslations: z.record(z.string()).optional(),
        points: z.number().min(0.5),
        allowPartialCredit: z.boolean().optional().default(false),
        options: z.array(QuestionOptionSchema).optional(),
        evaluationRubric: z.string().optional(),
        expectedKeywords: z.array(z.string()).optional(),
        tags: z.array(z.string()).optional(),
        category: z.string(),
        level: QuestionLevelEnum,
        // Note: examinationId is optional for question bank questions
        examinationId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // If no examinationId provided, create as a bank question
      // We'll need a default examination or handle bank questions differently
      const questionData = {
        ...input,
        examinationId: input.examinationId || null, // Will need to handle this based on schema
        displayOrder: 0, // Default order
        isRequired: true,
        createdBy: ctx.userId!,
        usageCount: 0,
      };

      const question = await ctx.db.question.create({
        data: questionData,
        include: {
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
            },
          },
        },
      });

      return { question };
    }),

  // Update an existing question
  updateQuestion: adminProcedure
    .input(
      z.object({
        id: z.string(),
        data: z.object({
          type: QuestionTypeEnum.optional(),
          questionText: z.string().optional(),
          questionTextTranslations: z.record(z.string()).optional(),
          explanation: z.string().optional(),
          explanationTranslations: z.record(z.string()).optional(),
          points: z.number().min(0.5).optional(),
          allowPartialCredit: z.boolean().optional(),
          options: z.array(QuestionOptionSchema).optional(),
          evaluationRubric: z.string().optional(),
          expectedKeywords: z.array(z.string()).optional(),
          tags: z.array(z.string()).optional(),
          category: z.string().optional(),
          level: QuestionLevelEnum.optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const question = await ctx.db.question.update({
        where: { id: input.id },
        data: input.data,
        include: {
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
            },
          },
        },
      });

      return { question };
    }),

  // Duplicate a question
  duplicateQuestion: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const originalQuestion = await ctx.db.question.findUnique({
        where: { id: input.id },
      });

      if (!originalQuestion) {
        throw new Error('Question not found');
      }

      const duplicatedQuestion = await ctx.db.question.create({
        data: {
          ...originalQuestion,
          id: undefined, // Let the database generate a new ID
          questionText: `${originalQuestion.questionText} (نسخة)`,
          usageCount: 0,
          createdBy: ctx.userId!,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        include: {
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
            },
          },
        },
      });

      return { question: duplicatedQuestion };
    }),

  // Delete a question
  deleteQuestion: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Check if question is being used in any answers first
      const answerCount = await ctx.db.answer.count({
        where: { questionId: input.id },
      });

      if (answerCount > 0) {
        throw new Error('Cannot delete question that has been answered by students');
      }

      await ctx.db.question.delete({
        where: { id: input.id },
      });

      return { success: true };
    }),

  // Bulk operations
  bulkDeleteQuestions: adminProcedure
    .input(z.object({ questionIds: z.array(z.string()) }))
    .mutation(async ({ ctx, input }) => {
      // Check if any questions are being used
      const answerCount = await ctx.db.answer.count({
        where: { questionId: { in: input.questionIds } },
      });

      if (answerCount > 0) {
        throw new Error('Cannot delete questions that have been answered by students');
      }

      const result = await ctx.db.question.deleteMany({
        where: { id: { in: input.questionIds } },
      });

      return { success: true, count: result.count };
    }),

  bulkUpdateQuestions: adminProcedure
    .input(
      z.object({
        questionIds: z.array(z.string()),
        data: z.object({
          category: z.string().optional(),
          level: QuestionLevelEnum.optional(),
          tags: z.array(z.string()).optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db.question.updateMany({
        where: { id: { in: input.questionIds } },
        data: input.data,
      });

      return { success: true, count: result.count };
    }),

  // Get question statistics
  getQuestionStats: adminProcedure
    .query(async ({ ctx }) => {
      const [
        totalQuestions,
        questionsByType,
        questionsByLevel,
        questionsByCategory,
        mostUsedQuestions,
        recentQuestions,
      ] = await Promise.all([
        ctx.db.question.count(),
        ctx.db.question.groupBy({
          by: ['type'],
          _count: { type: true },
        }),
        ctx.db.question.groupBy({
          by: ['level'],
          _count: { level: true },
        }),
        ctx.db.question.groupBy({
          by: ['category'],
          _count: { category: true },
        }),
        ctx.db.question.findMany({
          take: 10,
          orderBy: { usageCount: 'desc' },
          select: {
            id: true,
            questionText: true,
            type: true,
            usageCount: true,
            points: true,
          },
        }),
        ctx.db.question.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            questionText: true,
            type: true,
            level: true,
            createdAt: true,
          },
        }),
      ]);

      return {
        totalQuestions,
        questionsByType: questionsByType.reduce((acc, item) => {
          acc[item.type] = item._count.type;
          return acc;
        }, {} as Record<string, number>),
        questionsByLevel: questionsByLevel.reduce((acc, item) => {
          acc[item.level || 'UNKNOWN'] = item._count.level;
          return acc;
        }, {} as Record<string, number>),
        questionsByCategory: questionsByCategory.reduce((acc, item) => {
          acc[item.category] = item._count.category;
          return acc;
        }, {} as Record<string, number>),
        mostUsedQuestions,
        recentQuestions,
      };
    }),

  // Get questions for an examination (for exam creation)
  getQuestionsForExamination: adminProcedure
    .input(z.object({ 
      examinationId: z.string(),
      includeBank: z.boolean().optional().default(true),
    }))
    .query(async ({ ctx, input }) => {
      const where: Record<string, unknown> = {};

      if (input.includeBank) {
        where.OR = [
          { examinationId: input.examinationId },
          { examinationId: null }, // Bank questions
        ];
      } else {
        where.examinationId = input.examinationId;
      }

      const questions = await ctx.db.question.findMany({
        where,
        orderBy: { displayOrder: 'asc' },
        include: {
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
            },
          },
        },
      });

      return { questions };
    }),

  // Get question by ID (for preview/editing)
  getQuestionById: adminProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const question = await ctx.db.question.findUnique({
        where: { id: input.id },
        include: {
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
              course: {
                select: {
                  title: true,
                  titleTranslations: true,
                },
              },
            },
          },
        },
      });

      if (!question) {
        throw new Error('Question not found');
      }

      return { question };
    }),
});