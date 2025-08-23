import { z } from 'zod';
import { TRPCError } from '@trpc/server';

import {
  adminProcedure,
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from '@/server/api/trpc';
import { emailService } from '@/lib/email-service';
import { PushNotificationHelpers } from '@/lib/push-notification-helpers';

// Enums
const QuestionTypeEnum = z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE', 'ESSAY', 'SHORT_ANSWER']);
const SubmissionStatusEnum = z.enum(['IN_PROGRESS', 'SUBMITTED', 'UNDER_EVALUATION', 'EVALUATION_COMPLETE']);
const CourseLevelEnum = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);

// Answer submission schema
const AnswerSubmissionSchema = z.object({
  questionId: z.string(),
  answerText: z.string().optional(),
  selectedOptions: z.array(z.string()).optional(),
});

export const examinationRouter = createTRPCRouter({
  // Student endpoints
  
  // Get available examinations for a course
  getAvailableExaminations: protectedProcedure
    .input(z.object({ courseId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Check if user has active subscription to the course
      const subscription = await ctx.db.subscription.findFirst({
        where: {
          userId: ctx.userId,
          courseId: input.courseId,
          status: 'ACTIVE',
        },
      });

      if (!subscription) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You need an active subscription to access this course examinations',
        });
      }

      const examinations = await ctx.db.examination.findMany({
        where: {
          courseId: input.courseId,
          isPublished: true,
          OR: [
            { availableFrom: null },
            { availableFrom: { lte: new Date() } },
          ],
          AND: [
            {
              OR: [
                { availableUntil: null },
                { availableUntil: { gte: new Date() } },
              ],
            },
          ],
        },
        include: {
          course: {
            select: {
              title: true,
              titleTranslations: true,
            },
          },
          _count: {
            select: {
              questions: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      // Get user's submission attempts for each examination
      const examinationsWithAttempts = await Promise.all(
        examinations.map(async (exam) => {
          const attempts = await ctx.db.examinationSubmission.count({
            where: {
              examinationId: exam.id,
              userId: ctx.userId,
            },
          });

          const latestSubmission = await ctx.db.examinationSubmission.findFirst({
            where: {
              examinationId: exam.id,
              userId: ctx.userId,
            },
            orderBy: { createdAt: 'desc' },
          });

          const canAttempt = exam.maxAttempts ? attempts < exam.maxAttempts : true;

          return {
            ...exam,
            attemptCount: attempts,
            canAttempt,
            latestSubmission,
          };
        })
      );

      return { examinations: examinationsWithAttempts };
    }),

  // Start an examination
  startExamination: protectedProcedure
    .input(z.object({ examinationId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Get examination details
      const examination = await ctx.db.examination.findUnique({
        where: { id: input.examinationId },
        include: {
          course: {
            select: {
              id: true,
              title: true,
            },
          },
          questions: {
            where: { isRequired: true },
            orderBy: examination => examination.isRandomized ? [{ id: 'desc' }] : [{ displayOrder: 'asc' }],
            select: {
              id: true,
              type: true,
              questionText: true,
              questionTextTranslations: true,
              points: true,
              displayOrder: true,
              allowPartialCredit: true,
              options: true,
              isRequired: true,
            },
          },
        },
      });

      if (!examination) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Examination not found',
        });
      }

      if (!examination.isPublished) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'This examination is not available',
        });
      }

      // Check subscription
      const subscription = await ctx.db.subscription.findFirst({
        where: {
          userId: ctx.userId,
          courseId: examination.courseId,
          status: 'ACTIVE',
        },
      });

      if (!subscription) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You need an active subscription to take this examination',
        });
      }

      // Check if user has exceeded attempt limits
      if (examination.maxAttempts) {
        const attemptCount = await ctx.db.examinationSubmission.count({
          where: {
            examinationId: input.examinationId,
            userId: ctx.userId,
          },
        });

        if (attemptCount >= examination.maxAttempts) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: `You have exceeded the maximum number of attempts (${examination.maxAttempts})`,
          });
        }
      }

      // Check if user already has an in-progress submission
      const existingSubmission = await ctx.db.examinationSubmission.findFirst({
        where: {
          examinationId: input.examinationId,
          userId: ctx.userId,
          status: 'IN_PROGRESS',
        },
      });

      if (existingSubmission) {
        // Return existing submission with questions
        const questions = examination.questions.map(q => ({
          ...q,
          // Hide correct answers from students
          options: q.options ? (q.options as any[]).map((opt: any) => ({
            id: opt.id,
            text: opt.text,
            textTranslations: opt.textTranslations,
          })) : undefined,
        }));

        return {
          submission: existingSubmission,
          questions,
          timeLimit: examination.timeLimit,
        };
      }

      // Get current attempt number
      const attemptNumber = await ctx.db.examinationSubmission.count({
        where: {
          examinationId: input.examinationId,
          userId: ctx.userId,
        },
      }) + 1;

      // Create new submission
      const submission = await ctx.db.examinationSubmission.create({
        data: {
          userId: ctx.userId,
          examinationId: input.examinationId,
          attemptNumber,
          status: 'IN_PROGRESS',
          startedAt: new Date(),
          evaluationPriority: 0,
        },
      });

      // Prepare questions for student (hide correct answers)
      const questions = examination.questions.map(q => ({
        ...q,
        options: q.options ? (q.options as any[]).map((opt: any) => ({
          id: opt.id,
          text: opt.text,
          textTranslations: opt.textTranslations,
        })) : undefined,
      }));

      return {
        submission,
        questions,
        timeLimit: examination.timeLimit,
      };
    }),

  // Save answer (auto-save functionality)
  saveAnswer: protectedProcedure
    .input(z.object({
      submissionId: z.string(),
      questionId: z.string(),
      answerText: z.string().optional(),
      selectedOptions: z.array(z.string()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify submission belongs to user
      const submission = await ctx.db.examinationSubmission.findFirst({
        where: {
          id: input.submissionId,
          userId: ctx.userId,
          status: 'IN_PROGRESS',
        },
      });

      if (!submission) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Invalid submission or submission is no longer in progress',
        });
      }

      // Upsert answer
      const answer = await ctx.db.answer.upsert({
        where: {
          submissionId_questionId: {
            submissionId: input.submissionId,
            questionId: input.questionId,
          },
        },
        update: {
          answerText: input.answerText,
          selectedOptions: input.selectedOptions ? JSON.stringify(input.selectedOptions) : null,
          isDraft: true,
          lastAutoSaveAt: new Date(),
        },
        create: {
          submissionId: input.submissionId,
          questionId: input.questionId,
          answerText: input.answerText,
          selectedOptions: input.selectedOptions ? JSON.stringify(input.selectedOptions) : null,
          isDraft: true,
          lastAutoSaveAt: new Date(),
        },
      });

      return { answer };
    }),

  // Submit examination
  submitExamination: protectedProcedure
    .input(z.object({ submissionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Verify submission belongs to user
      const submission = await ctx.db.examinationSubmission.findFirst({
        where: {
          id: input.submissionId,
          userId: ctx.userId,
          status: 'IN_PROGRESS',
        },
        include: {
          examination: {
            include: {
              questions: true,
            },
          },
          answers: true,
        },
      });

      if (!submission) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Invalid submission or submission is no longer in progress',
        });
      }

      // Calculate time spent
      const timeSpent = Math.floor((Date.now() - submission.startedAt.getTime()) / 1000);

      // Mark all answers as final (not draft)
      await ctx.db.answer.updateMany({
        where: { submissionId: input.submissionId },
        data: { isDraft: false },
      });

      // Update submission status
      const updatedSubmission = await ctx.db.examinationSubmission.update({
        where: { id: input.submissionId },
        data: {
          status: 'SUBMITTED',
          submittedAt: new Date(),
          timeSpent,
        },
        include: {
          examination: {
            select: {
              title: true,
              titleTranslations: true,
              requiresManualEvaluation: true,
              course: {
                select: {
                  title: true,
                  titleTranslations: true,
                },
              },
            },
          },
          user: {
            select: {
              email: true,
              name: true,
            },
          },
        },
      });

      // Send examination submitted email (non-blocking)
      const examTitle = updatedSubmission.examination.title;
      const courseName = updatedSubmission.examination.course?.title || 'Course';
      
      if (updatedSubmission.user?.email) {
        emailService.sendEvaluationStatusEmail({
          userEmail: updatedSubmission.user.email,
          userName: updatedSubmission.user.name || undefined,
          userId: ctx.userId,
          submissionId: updatedSubmission.id,
          examTitle,
          courseName,
          status: 'SUBMITTED',
        }).catch(error => {
          console.error('Failed to send examination submitted email:', error);
          // Don't fail submission if email fails
        });

        // Send push notification (non-blocking)
        PushNotificationHelpers.notifyExaminationSubmitted(ctx, {
          userId: ctx.userId,
          userEmail: updatedSubmission.user.email,
          userName: updatedSubmission.user.name || 'الطالب',
          examTitle,
          courseName,
          submissionId: updatedSubmission.id
        }).catch(error => {
          console.error('Failed to send examination submitted push notification:', error);
        });
      }

      return { submission: updatedSubmission };
    }),

  // Get submission results
  getSubmissionResults: protectedProcedure
    .input(z.object({ submissionId: z.string() }))
    .query(async ({ ctx, input }) => {
      const submission = await ctx.db.examinationSubmission.findFirst({
        where: {
          id: input.submissionId,
          userId: ctx.userId,
        },
        include: {
          examination: {
            include: {
              course: {
                select: {
                  title: true,
                  titleTranslations: true,
                },
              },
            },
          },
          answers: {
            include: {
              question: {
                select: {
                  id: true,
                  type: true,
                  questionText: true,
                  questionTextTranslations: true,
                  explanation: true,
                  explanationTranslations: true,
                  points: true,
                  options: true,
                },
              },
            },
          },
        },
      });

      if (!submission) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Submission not found',
        });
      }

      // Get certificate if available
      const certificate = await ctx.db.certificate.findFirst({
        where: { submissionId: input.submissionId },
      });

      return {
        submission,
        answers: submission.answers,
        certificate,
      };
    }),

  // Get user's submissions
  getMySubmissions: protectedProcedure
    .input(z.object({ 
      courseId: z.string().optional(),
      status: SubmissionStatusEnum.optional(),
      limit: z.number().optional().default(20),
    }))
    .query(async ({ ctx, input }) => {
      const where: any = {
        userId: ctx.userId,
      };

      if (input.courseId) {
        where.examination = {
          courseId: input.courseId,
        };
      }

      if (input.status) {
        where.status = input.status;
      }

      const submissions = await ctx.db.examinationSubmission.findMany({
        where,
        take: input.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
              passingScore: true,
              course: {
                select: {
                  title: true,
                  titleTranslations: true,
                },
              },
            },
          },
          _count: {
            select: {
              answers: true,
            },
          },
        },
      });

      return { submissions };
    }),

  // Admin endpoints

  // Get all submissions for evaluation
  getSubmissionsForEvaluation: adminProcedure
    .input(z.object({
      status: SubmissionStatusEnum.optional().default('SUBMITTED'),
      courseId: z.string().optional(),
      priority: z.number().optional(),
      limit: z.number().optional().default(20),
      cursor: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const where: any = {
        status: input.status,
      };

      if (input.courseId) {
        where.examination = {
          courseId: input.courseId,
        };
      }

      if (input.priority !== undefined) {
        where.evaluationPriority = { gte: input.priority };
      }

      const submissions = await ctx.db.examinationSubmission.findMany({
        where,
        take: input.limit + 1,
        cursor: input.cursor ? { id: input.cursor } : undefined,
        orderBy: [
          { evaluationPriority: 'desc' },
          { submittedAt: 'asc' }, // FIFO for same priority
        ],
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
              passingScore: true,
              course: {
                select: {
                  title: true,
                  titleTranslations: true,
                },
              },
            },
          },
          evaluator: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      let nextCursor: string | undefined = undefined;
      if (submissions.length > input.limit) {
        const nextItem = submissions.pop();
        nextCursor = nextItem!.id;
      }

      // Get queue statistics
      const queueStats = {
        pending: await ctx.db.examinationSubmission.count({
          where: { status: 'SUBMITTED' },
        }),
        inProgress: await ctx.db.examinationSubmission.count({
          where: { status: 'UNDER_EVALUATION' },
        }),
      };

      return {
        submissions,
        nextCursor,
        queueStats,
      };
    }),

  // Start evaluation (assign to evaluator)
  startEvaluation: adminProcedure
    .input(z.object({ submissionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const submission = await ctx.db.examinationSubmission.update({
        where: {
          id: input.submissionId,
          status: 'SUBMITTED',
        },
        data: {
          status: 'UNDER_EVALUATION',
          evaluatedBy: ctx.userId,
        },
        include: {
          examination: {
            include: {
              questions: {
                orderBy: { displayOrder: 'asc' },
              },
            },
          },
          answers: {
            include: {
              question: true,
            },
            orderBy: {
              question: { displayOrder: 'asc' },
            },
          },
        },
      });

      return { submission };
    }),

  // Evaluate individual answer
  evaluateAnswer: adminProcedure
    .input(z.object({
      answerId: z.string(),
      pointsAwarded: z.number().min(0),
      evaluatorComments: z.string().optional(),
      isCorrect: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const answer = await ctx.db.answer.update({
        where: { id: input.answerId },
        data: {
          pointsAwarded: input.pointsAwarded,
          evaluatorComments: input.evaluatorComments,
          isCorrect: input.isCorrect,
        },
        include: {
          question: {
            select: {
              points: true,
            },
          },
        },
      });

      return { answer };
    }),

  // Complete evaluation
  completeEvaluation: adminProcedure
    .input(z.object({
      submissionId: z.string(),
      overallFeedback: z.string().optional(),
      improvementSuggestions: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Calculate total points
      const answers = await ctx.db.answer.findMany({
        where: { submissionId: input.submissionId },
        include: {
          question: {
            select: { points: true },
          },
        },
      });

      const totalPoints = answers.reduce((sum, answer) => sum + answer.question.points, 0);
      const obtainedPoints = answers.reduce((sum, answer) => sum + (answer.pointsAwarded || 0), 0);
      const percentage = totalPoints > 0 ? (obtainedPoints / totalPoints) * 100 : 0;

      // Get examination to check passing score
      const examination = await ctx.db.examination.findFirst({
        where: {
          submissions: {
            some: { id: input.submissionId },
          },
        },
      });

      const passed = examination ? percentage >= examination.passingScore : false;

      // Update submission
      const submission = await ctx.db.examinationSubmission.update({
        where: { id: input.submissionId },
        data: {
          status: 'EVALUATION_COMPLETE',
          evaluatedAt: new Date(),
          totalPoints,
          obtainedPoints,
          percentage,
          passed,
          overallFeedback: input.overallFeedback,
          improvementSuggestions: input.improvementSuggestions,
        },
        include: {
          examination: {
            select: {
              courseId: true,
            },
          },
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      // Generate certificate if passed
      let certificate = null;
      if (passed && submission.examination && submission.user) {
        certificate = await ctx.db.certificate.create({
          data: {
            userId: submission.userId,
            courseId: submission.examination.courseId,
            submissionId: input.submissionId,
            certificateNumber: `CERT-${Date.now()}-${submission.userId.slice(-6)}`,
            recipientName: submission.user.name,
            // Get course name for certificate
            courseName: 'Course Title', // TODO: Fetch actual course name
            organizationName: 'Organization Name', // TODO: Fetch actual organization name
            verificationCode: `${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`,
            language: 'AR',
            issuedAt: new Date(),
          },
        });
      }

      return { submission, certificate };
    }),

  // Create examination
  createExamination: adminProcedure
    .input(z.object({
      courseId: z.string(),
      title: z.string().min(1),
      titleTranslations: z.record(z.string()).optional(),
      description: z.string().optional(),
      descriptionTranslations: z.record(z.string()).optional(),
      instructions: z.string().optional(),
      instructionsTranslations: z.record(z.string()).optional(),
      timeLimit: z.number().optional(),
      passingScore: z.number().min(0).max(100),
      maxAttempts: z.number().optional(),
      isRandomized: z.boolean().optional().default(false),
      availableFrom: z.date().optional(),
      availableUntil: z.date().optional(),
      prerequisiteCourseId: z.string().optional(),
      requiresManualEvaluation: z.boolean().optional().default(true),
      evaluationInstructions: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const examination = await ctx.db.examination.create({
        data: {
          ...input,
          isPublished: false, // Created as draft
        },
        include: {
          course: {
            select: {
              title: true,
              titleTranslations: true,
            },
          },
        },
      });

      return { examination };
    }),

  // Get examination analytics
  getExaminationAnalytics: adminProcedure
    .input(z.object({ examinationId: z.string() }))
    .query(async ({ ctx, input }) => {
      const [
        examination,
        submissions,
        questionStats,
      ] = await Promise.all([
        ctx.db.examination.findUnique({
          where: { id: input.examinationId },
          include: {
            course: {
              select: {
                title: true,
                titleTranslations: true,
              },
            },
          },
        }),
        ctx.db.examinationSubmission.findMany({
          where: {
            examinationId: input.examinationId,
            status: 'EVALUATION_COMPLETE',
          },
          select: {
            percentage: true,
            passed: true,
            timeSpent: true,
            attemptNumber: true,
          },
        }),
        ctx.db.answer.groupBy({
          by: ['questionId'],
          where: {
            submission: {
              examinationId: input.examinationId,
              status: 'EVALUATION_COMPLETE',
            },
          },
          _avg: {
            pointsAwarded: true,
          },
          _count: {
            isCorrect: true,
          },
        }),
      ]);

      if (!examination) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Examination not found',
        });
      }

      const totalAttempts = submissions.length;
      const averageScore = submissions.length > 0 
        ? submissions.reduce((sum, sub) => sum + (sub.percentage || 0), 0) / submissions.length 
        : 0;
      const passRate = submissions.length > 0 
        ? (submissions.filter(sub => sub.passed).length / submissions.length) * 100 
        : 0;

      const averageTimeSpent = submissions.length > 0 
        ? submissions.reduce((sum, sub) => sum + (sub.timeSpent || 0), 0) / submissions.length 
        : 0;

      return {
        examination,
        analytics: {
          totalAttempts,
          averageScore,
          passRate,
          averageTimeSpent,
          questionDifficulty: questionStats.reduce((acc, stat) => {
            acc[stat.questionId] = stat._avg.pointsAwarded || 0;
            return acc;
          }, {} as Record<string, number>),
        },
      };
    }),
});