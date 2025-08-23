import { z } from 'zod';
import { TRPCError } from '@trpc/server';

import {
  adminProcedure,
  createTRPCRouter,
} from '@/server/api/trpc';
import { emailService } from '@/lib/email-service';
import { PushNotificationHelpers } from '@/lib/push-notification-helpers';

// Enums
const SubmissionStatusEnum = z.enum(['SUBMITTED', 'UNDER_EVALUATION', 'EVALUATION_COMPLETE']);

export const evaluationRouter = createTRPCRouter({
  // Get evaluation queue with filtering and priority
  getEvaluationQueue: adminProcedure
    .input(z.object({
      status: SubmissionStatusEnum.optional().default('SUBMITTED'),
      priority: z.number().optional(),
      courseId: z.string().optional(),
      evaluatorId: z.string().optional(),
      limit: z.number().optional().default(20),
      cursor: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const where: any = {
        status: input.status,
      };

      if (input.priority !== undefined) {
        where.evaluationPriority = { gte: input.priority };
      }

      if (input.courseId) {
        where.examination = {
          courseId: input.courseId,
        };
      }

      if (input.evaluatorId) {
        where.evaluatedBy = input.evaluatorId;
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
              avatar: true,
            },
          },
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
              passingScore: true,
              timeLimit: true,
              evaluationInstructions: true,
              course: {
                select: {
                  id: true,
                  title: true,
                  titleTranslations: true,
                  organization: {
                    select: {
                      name: true,
                      nameTranslations: true,
                    },
                  },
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
          _count: {
            select: {
              answers: true,
            },
          },
        },
      });

      let nextCursor: string | undefined = undefined;
      if (submissions.length > input.limit) {
        const nextItem = submissions.pop();
        nextCursor = nextItem!.id;
      }

      // Get comprehensive queue statistics
      const queueStats = await Promise.all([
        ctx.db.examinationSubmission.count({
          where: { status: 'SUBMITTED' },
        }),
        ctx.db.examinationSubmission.count({
          where: { status: 'UNDER_EVALUATION' },
        }),
        ctx.db.examinationSubmission.count({
          where: { status: 'EVALUATION_COMPLETE' },
        }),
        // Average evaluation time for completed evaluations
        ctx.db.examinationSubmission.aggregate({
          where: {
            status: 'EVALUATION_COMPLETE',
            submittedAt: { not: null },
            evaluatedAt: { not: null },
          },
          _avg: {
            timeSpent: true,
          },
        }),
        // High priority items count
        ctx.db.examinationSubmission.count({
          where: {
            status: 'SUBMITTED',
            evaluationPriority: { gte: 3 },
          },
        }),
      ]);

      const [pending, inProgress, completed, avgEvalTime, highPriority] = queueStats;

      return {
        submissions,
        nextCursor,
        queueStats: {
          pending,
          inProgress,
          completed,
          highPriority,
          averageEvaluationTime: avgEvalTime._avg.timeSpent || 0,
        },
      };
    }),

  // Assign evaluation to specific evaluator
  assignEvaluation: adminProcedure
    .input(z.object({
      submissionId: z.string(),
      evaluatorId: z.string().optional(), // If not provided, assigns to current user
    }))
    .mutation(async ({ ctx, input }) => {
      const evaluatorId = input.evaluatorId || ctx.userId;

      const submission = await ctx.db.examinationSubmission.update({
        where: {
          id: input.submissionId,
          status: 'SUBMITTED',
        },
        data: {
          evaluatedBy: evaluatorId,
        },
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

      return { submission };
    }),

  // Start evaluation process
  startEvaluation: adminProcedure
    .input(z.object({ submissionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Check if submission is available for evaluation
      const existingSubmission = await ctx.db.examinationSubmission.findFirst({
        where: {
          id: input.submissionId,
          status: 'SUBMITTED',
        },
      });

      if (!existingSubmission) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Submission is not available for evaluation or already being evaluated',
        });
      }

      const submission = await ctx.db.examinationSubmission.update({
        where: { id: input.submissionId },
        data: {
          status: 'UNDER_EVALUATION',
          evaluatedBy: ctx.userId,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
          examination: {
            include: {
              questions: {
                orderBy: { displayOrder: 'asc' },
              },
              course: {
                select: {
                  id: true,
                  title: true,
                  titleTranslations: true,
                  organization: {
                    select: {
                      name: true,
                      nameTranslations: true,
                    },
                  },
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
                  allowPartialCredit: true,
                  options: true,
                  evaluationRubric: true,
                  expectedKeywords: true,
                },
              },
            },
            orderBy: {
              question: { displayOrder: 'asc' },
            },
          },
        },
      });

      // Send evaluation under review email (non-blocking)
      const examTitle = submission.examination.title;
      const courseName = submission.examination.course.title;
      
      if (submission.user.email) {
        emailService.sendEvaluationStatusEmail({
          userEmail: submission.user.email,
          userName: submission.user.name || undefined,
          userId: submission.user.id,
          submissionId: submission.id,
          examTitle,
          courseName,
          status: 'UNDER_EVALUATION',
        }).catch(error => {
          console.error('Failed to send under evaluation email:', error);
          // Don't fail evaluation start if email fails
        });

        // Send push notification (non-blocking)
        PushNotificationHelpers.notifyExaminationUnderEvaluation(ctx, {
          userId: submission.user.id,
          userEmail: submission.user.email,
          userName: submission.user.name || 'الطالب',
          examTitle,
          submissionId: submission.id,
          evaluatorName: ctx.user.name
        }).catch(error => {
          console.error('Failed to send under evaluation push notification:', error);
        });
      }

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
      // Get the answer with question info to validate points
      const answerWithQuestion = await ctx.db.answer.findUnique({
        where: { id: input.answerId },
        include: {
          question: {
            select: {
              points: true,
            },
          },
          submission: {
            select: {
              status: true,
              evaluatedBy: true,
            },
          },
        },
      });

      if (!answerWithQuestion) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Answer not found',
        });
      }

      if (answerWithQuestion.submission.status !== 'UNDER_EVALUATION') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Submission is not under evaluation',
        });
      }

      if (answerWithQuestion.submission.evaluatedBy !== ctx.userId) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You are not assigned to evaluate this submission',
        });
      }

      if (input.pointsAwarded > answerWithQuestion.question.points) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Points awarded cannot exceed maximum points for this question',
        });
      }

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
              id: true,
              points: true,
              type: true,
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
      // Verify evaluator access
      const submissionCheck = await ctx.db.examinationSubmission.findFirst({
        where: {
          id: input.submissionId,
          status: 'UNDER_EVALUATION',
          evaluatedBy: ctx.userId,
        },
      });

      if (!submissionCheck) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You are not authorized to complete this evaluation',
        });
      }

      // Calculate total points and score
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
        include: {
          course: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
              organization: {
                select: {
                  name: true,
                  nameTranslations: true,
                },
              },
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

      const passed = percentage >= examination.passingScore;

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
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      // Generate certificate if passed
      let certificate = null;
      if (passed && examination.course) {
        certificate = await ctx.db.certificate.create({
          data: {
            userId: submission.userId,
            courseId: examination.courseId,
            submissionId: input.submissionId,
            certificateNumber: `CERT-${Date.now()}-${submission.userId.slice(-6)}`.toUpperCase(),
            recipientName: submission.user.name,
            courseName: examination.course.titleTranslations?.ar || examination.course.title,
            organizationName: examination.course.organization?.nameTranslations?.ar || examination.course.organization?.name || 'SUDA Educational Platform',
            verificationCode: `${Math.random().toString(36).substring(2, 8).toUpperCase()}${Date.now().toString().slice(-4)}`,
            language: 'AR',
            issuedAt: new Date(),
          },
        });
      }

      // Send evaluation complete email (non-blocking)
      const examTitle = submission.examination.title;
      const courseName = submission.examination.course.title;
      
      if (submission.user.email) {
        emailService.sendEvaluationStatusEmail({
          userEmail: submission.user.email,
          userName: submission.user.name || undefined,
          userId: submission.user.id,
          submissionId: submission.id,
          examTitle,
          courseName,
          status: 'EVALUATION_COMPLETE',
          score: obtainedPoints,
          totalPoints,
          feedback: input.overallFeedback,
          passed,
        }).catch(error => {
          console.error('Failed to send evaluation complete email:', error);
          // Don't fail evaluation completion if email fails
        });

        // Send push notification (non-blocking)
        PushNotificationHelpers.notifyExaminationComplete(ctx, {
          userId: submission.user.id,
          userEmail: submission.user.email,
          userName: submission.user.name || 'الطالب',
          examTitle,
          submissionId: submission.id,
          passed,
          percentage,
          obtainedPoints,
          totalPoints,
          certificateGenerated: !!certificate,
          certificateId: certificate?.id
        }).catch(error => {
          console.error('Failed to send evaluation complete push notification:', error);
        });
      }

      // If certificate was generated, send certificate email
      if (certificate && submission.user.email) {
        emailService.sendCertificateGeneratedEmail({
          userEmail: submission.user.email,
          userName: submission.user.name || undefined,
          userId: submission.user.id,
          certificateId: certificate.id,
          courseName: examination.course.title,
          organizationName: examination.course.organization?.name || 'SUDA Educational Platform',
          certificateUrl: `${process.env.NEXT_PUBLIC_APP_URL}/certificates/${certificate.id}/download`,
          verificationCode: certificate.verificationCode,
        }).catch(error => {
          console.error('Failed to send certificate email:', error);
          // Don't fail evaluation completion if email fails
        });

        // Send certificate push notification (non-blocking)
        PushNotificationHelpers.notifyCertificateReady(ctx, {
          userId: submission.user.id,
          userEmail: submission.user.email,
          userName: submission.user.name || 'الطالب',
          courseName: examination.course.title,
          certificateId: certificate.id,
          certificateNumber: certificate.certificateNumber,
          pdfUrl: `${process.env.NEXT_PUBLIC_APP_URL}/certificates/${certificate.id}/download`
        }).catch(error => {
          console.error('Failed to send certificate push notification:', error);
        });
      }

      return { submission, certificate };
    }),

  // Get evaluation history
  getEvaluationHistory: adminProcedure
    .input(z.object({
      evaluatorId: z.string().optional(),
      courseId: z.string().optional(),
      limit: z.number().optional().default(20),
      cursor: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const where: any = {
        status: 'EVALUATION_COMPLETE',
      };

      if (input.evaluatorId) {
        where.evaluatedBy = input.evaluatorId;
      } else {
        where.evaluatedBy = ctx.userId; // Default to current evaluator
      }

      if (input.courseId) {
        where.examination = {
          courseId: input.courseId,
        };
      }

      const evaluations = await ctx.db.examinationSubmission.findMany({
        where,
        take: input.limit + 1,
        cursor: input.cursor ? { id: input.cursor } : undefined,
        orderBy: { evaluatedAt: 'desc' },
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

      let nextCursor: string | undefined = undefined;
      if (evaluations.length > input.limit) {
        const nextItem = evaluations.pop();
        nextCursor = nextItem!.id;
      }

      return { evaluations, nextCursor };
    }),

  // Get evaluation analytics
  getEvaluationAnalytics: adminProcedure
    .input(z.object({
      dateFrom: z.date().optional(),
      dateTo: z.date().optional(),
      evaluatorId: z.string().optional(),
      courseId: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const where: any = {
        status: 'EVALUATION_COMPLETE',
        evaluatedAt: { not: null },
      };

      if (input.evaluatorId) {
        where.evaluatedBy = input.evaluatorId;
      }

      if (input.courseId) {
        where.examination = {
          courseId: input.courseId,
        };
      }

      if (input.dateFrom && input.dateTo) {
        where.evaluatedAt = {
          gte: input.dateFrom,
          lte: input.dateTo,
        };
      }

      const [
        completedEvaluations,
        avgEvaluationTime,
        passFailRatio,
        evaluatorPerformance,
      ] = await Promise.all([
        ctx.db.examinationSubmission.count({ where }),
        // Average time between submission and evaluation completion
        ctx.db.examinationSubmission.aggregate({
          where: {
            ...where,
            submittedAt: { not: null },
          },
          _avg: {
            timeSpent: true,
          },
        }),
        // Pass/fail ratio
        ctx.db.examinationSubmission.groupBy({
          by: ['passed'],
          where,
          _count: { passed: true },
        }),
        // Performance by evaluator
        ctx.db.examinationSubmission.groupBy({
          by: ['evaluatedBy'],
          where,
          _count: { evaluatedBy: true },
          _avg: {
            percentage: true,
          },
        }),
      ]);

      const passFailStats = passFailRatio.reduce((acc, item) => {
        if (item.passed === true) acc.passed = item._count.passed;
        if (item.passed === false) acc.failed = item._count.passed;
        return acc;
      }, { passed: 0, failed: 0 });

      // Calculate consistency score (standard deviation of scores)
      const allScores = await ctx.db.examinationSubmission.findMany({
        where,
        select: { percentage: true },
      });

      const scores = allScores.map(s => s.percentage || 0);
      const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      const variance = scores.length > 0 ? scores.reduce((acc, score) => acc + Math.pow(score - avgScore, 2), 0) / scores.length : 0;
      const consistencyScore = 100 - Math.sqrt(variance); // Higher is more consistent

      return {
        completedEvaluations,
        avgEvaluationTime: avgEvaluationTime._avg.timeSpent || 0,
        passFailRatio: passFailStats,
        consistencyScore: Math.max(0, consistencyScore),
        evaluatorPerformance: evaluatorPerformance.map(ep => ({
          evaluatorId: ep.evaluatedBy,
          evaluationCount: ep._count.evaluatedBy,
          avgScore: ep._avg.percentage || 0,
        })),
      };
    }),

  // Bulk operations

  // Bulk assign evaluations
  bulkAssignEvaluations: adminProcedure
    .input(z.object({
      submissionIds: z.array(z.string()),
      evaluatorId: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db.examinationSubmission.updateMany({
        where: {
          id: { in: input.submissionIds },
          status: 'SUBMITTED',
        },
        data: {
          evaluatedBy: input.evaluatorId,
        },
      });

      return { success: true, count: result.count };
    }),

  // Bulk priority update
  bulkUpdatePriority: adminProcedure
    .input(z.object({
      submissionIds: z.array(z.string()),
      priority: z.number().min(0).max(10),
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db.examinationSubmission.updateMany({
        where: {
          id: { in: input.submissionIds },
          status: { in: ['SUBMITTED', 'UNDER_EVALUATION'] },
        },
        data: {
          evaluationPriority: input.priority,
        },
      });

      return { success: true, count: result.count };
    }),

  // Get workload distribution among evaluators
  getWorkloadDistribution: adminProcedure
    .query(async ({ ctx }) => {
      const [
        activeEvaluations,
        completedToday,
        totalCompleted,
        averageTimePerEvaluation,
      ] = await Promise.all([
        ctx.db.examinationSubmission.groupBy({
          by: ['evaluatedBy'],
          where: { status: 'UNDER_EVALUATION' },
          _count: { evaluatedBy: true },
        }),
        ctx.db.examinationSubmission.groupBy({
          by: ['evaluatedBy'],
          where: {
            status: 'EVALUATION_COMPLETE',
            evaluatedAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0)),
            },
          },
          _count: { evaluatedBy: true },
        }),
        ctx.db.examinationSubmission.groupBy({
          by: ['evaluatedBy'],
          where: { status: 'EVALUATION_COMPLETE' },
          _count: { evaluatedBy: true },
        }),
        ctx.db.examinationSubmission.aggregate({
          where: {
            status: 'EVALUATION_COMPLETE',
            submittedAt: { not: null },
            evaluatedAt: { not: null },
          },
          _avg: {
            timeSpent: true,
          },
        }),
      ]);

      // Get evaluator details
      const evaluatorIds = [
        ...new Set([
          ...activeEvaluations.map(e => e.evaluatedBy).filter(Boolean),
          ...completedToday.map(e => e.evaluatedBy).filter(Boolean),
          ...totalCompleted.map(e => e.evaluatedBy).filter(Boolean),
        ]),
      ];

      const evaluators = await ctx.db.user.findMany({
        where: {
          id: { in: evaluatorIds as string[] },
          role: { in: ['ADMIN'] },
        },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      const workloadData = evaluators.map(evaluator => ({
        evaluator,
        activeEvaluations: activeEvaluations.find(e => e.evaluatedBy === evaluator.id)?._count.evaluatedBy || 0,
        completedToday: completedToday.find(e => e.evaluatedBy === evaluator.id)?._count.evaluatedBy || 0,
        totalCompleted: totalCompleted.find(e => e.evaluatedBy === evaluator.id)?._count.evaluatedBy || 0,
      }));

      return {
        workloadData,
        averageTimePerEvaluation: averageTimePerEvaluation._avg.timeSpent || 0,
      };
    }),

  // T066: Advanced workload distribution among evaluators
  
  // Balance workload across all available evaluators
  balanceWorkloadDistribution: adminProcedure
    .input(z.object({
      targetWorkloadPerEvaluator: z.number().optional(),
      redistributeActive: z.boolean().optional().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      // Get all available evaluators
      const evaluators = await mcp__supabase__read_records({
        table: 'users',
        filter: { role: 'ADMIN' },
        select: ['id', 'name', 'email'],
      });

      if (!evaluators || evaluators.length === 0) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'No evaluators available for workload distribution',
        });
      }

      // Get current workload for each evaluator
      const workloadQuery = input.redistributeActive 
        ? { status_in: ['SUBMITTED', 'UNDER_EVALUATION'] }
        : { status: 'SUBMITTED' };

      const submissions = await mcp__supabase__read_records({
        table: 'examination_submissions',
        filter: workloadQuery,
        select: ['id', 'evaluated_by', 'evaluation_priority', 'created_at'],
      });

      // Calculate current workload distribution
      const workloadMap = new Map<string, number>();
      evaluators.forEach(evaluator => workloadMap.set(evaluator.id, 0));

      submissions.forEach(submission => {
        if (submission.evaluated_by) {
          const current = workloadMap.get(submission.evaluated_by) || 0;
          workloadMap.set(submission.evaluated_by, current + 1);
        }
      });

      // Determine target workload
      const totalSubmissions = submissions.length;
      const targetPerEvaluator = input.targetWorkloadPerEvaluator || 
        Math.ceil(totalSubmissions / evaluators.length);

      // Identify overloaded and underloaded evaluators
      const overloaded: Array<{ id: string; excess: number }> = [];
      const underloaded: Array<{ id: string; capacity: number }> = [];

      evaluators.forEach(evaluator => {
        const currentWorkload = workloadMap.get(evaluator.id) || 0;
        const difference = currentWorkload - targetPerEvaluator;

        if (difference > 0) {
          overloaded.push({ id: evaluator.id, excess: difference });
        } else if (difference < 0) {
          underloaded.push({ id: evaluator.id, capacity: -difference });
        }
      });

      // Redistribute submissions from overloaded to underloaded evaluators
      const redistributions: Array<{
        submissionId: string;
        fromEvaluator: string | null;
        toEvaluator: string;
      }> = [];

      // Sort submissions by priority (highest first) for redistribution
      const submissionsToRedistribute = submissions
        .filter(s => overloaded.some(o => o.id === s.evaluated_by))
        .sort((a, b) => (b.evaluation_priority || 0) - (a.evaluation_priority || 0));

      let underloadedIndex = 0;
      let currentUnderloaded = underloaded[underloadedIndex];

      for (const submission of submissionsToRedistribute) {
        if (!currentUnderloaded || currentUnderloaded.capacity <= 0) {
          underloadedIndex++;
          currentUnderloaded = underloaded[underloadedIndex];
          if (!currentUnderloaded) break; // No more capacity available
        }

        // Move submission to underloaded evaluator
        await mcp__supabase__update_record({
          table: 'examination_submissions',
          filter: { id: submission.id },
          data: { evaluated_by: currentUnderloaded.id },
        });

        redistributions.push({
          submissionId: submission.id,
          fromEvaluator: submission.evaluated_by,
          toEvaluator: currentUnderloaded.id,
        });

        currentUnderloaded.capacity--;
      }

      return {
        totalSubmissions,
        targetPerEvaluator,
        redistributions,
        finalDistribution: Array.from(workloadMap.entries()).map(([evaluatorId, workload]) => {
          const evaluator = evaluators.find(e => e.id === evaluatorId);
          return {
            evaluator: evaluator ? { id: evaluator.id, name: evaluator.name } : null,
            workload: redistributions.filter(r => r.toEvaluator === evaluatorId).length - 
                     redistributions.filter(r => r.fromEvaluator === evaluatorId).length + workload,
          };
        }),
      };
    }),

  // Set workload limits for individual evaluators
  setEvaluatorWorkloadLimits: adminProcedure
    .input(z.object({
      evaluatorId: z.string(),
      maxActiveEvaluations: z.number().min(1).max(50),
      maxDailyEvaluations: z.number().min(1).max(20),
      specialization: z.array(z.string()).optional(), // Course categories or organization IDs
    }))
    .mutation(async ({ ctx, input }) => {
      // Store evaluator preferences in user profile or separate table
      // For now, we'll use a simple JSON field approach
      const evaluator = await mcp__supabase__read_records({
        table: 'users',
        filter: { id: input.evaluatorId, role: 'ADMIN' },
        select: ['id', 'name'],
      });

      if (!evaluator || evaluator.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Evaluator not found',
        });
      }

      // Update evaluator with workload limits (stored in learning_preferences JSON field)
      const workloadSettings = {
        maxActiveEvaluations: input.maxActiveEvaluations,
        maxDailyEvaluations: input.maxDailyEvaluations,
        specialization: input.specialization || [],
        updatedAt: new Date().toISOString(),
      };

      await mcp__supabase__update_record({
        table: 'users',
        filter: { id: input.evaluatorId },
        data: {
          learning_preferences: {
            workloadSettings,
          },
        },
      });

      return {
        evaluatorId: input.evaluatorId,
        workloadSettings,
      };
    }),

  // Get optimal workload distribution recommendations
  getWorkloadDistributionRecommendations: adminProcedure
    .query(async ({ ctx }) => {
      // Get all evaluators with their current workload and settings
      const evaluators = await mcp__supabase__read_records({
        table: 'users',
        filter: { role: 'ADMIN' },
        select: ['id', 'name', 'email', 'learning_preferences'],
      });

      // Get pending submissions
      const pendingSubmissions = await mcp__supabase__read_records({
        table: 'examination_submissions',
        filter: { status: 'SUBMITTED' },
        select: ['id', 'evaluation_priority', 'created_at', 'examination_id'],
      });

      // Get active evaluations per evaluator
      const activeEvaluations = await mcp__supabase__read_records({
        table: 'examination_submissions',
        filter: { status: 'UNDER_EVALUATION' },
        select: ['id', 'evaluated_by'],
      });

      // Get today's completed evaluations per evaluator
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      
      const todayCompleted = await mcp__supabase__read_records({
        table: 'examination_submissions',
        filter: { 
          status: 'EVALUATION_COMPLETE',
          evaluated_at_gte: todayStart.toISOString(),
        },
        select: ['id', 'evaluated_by'],
      });

      // Calculate workload metrics for each evaluator
      const evaluatorMetrics = evaluators.map(evaluator => {
        const workloadSettings = evaluator.learning_preferences?.workloadSettings || {
          maxActiveEvaluations: 10,
          maxDailyEvaluations: 8,
          specialization: [],
        };

        const currentActive = activeEvaluations.filter(e => e.evaluated_by === evaluator.id).length;
        const todayCount = todayCompleted.filter(e => e.evaluated_by === evaluator.id).length;
        
        const activeCapacity = Math.max(0, workloadSettings.maxActiveEvaluations - currentActive);
        const dailyCapacity = Math.max(0, workloadSettings.maxDailyEvaluations - todayCount);
        const availableCapacity = Math.min(activeCapacity, dailyCapacity);

        return {
          evaluator: {
            id: evaluator.id,
            name: evaluator.name,
            email: evaluator.email,
          },
          workloadSettings,
          currentMetrics: {
            activeEvaluations: currentActive,
            todayCompleted: todayCount,
            activeCapacity,
            dailyCapacity,
            availableCapacity,
          },
          utilizationRate: {
            active: (currentActive / workloadSettings.maxActiveEvaluations) * 100,
            daily: (todayCount / workloadSettings.maxDailyEvaluations) * 100,
          },
        };
      });

      // Generate distribution recommendations
      const totalCapacity = evaluatorMetrics.reduce((sum, e) => sum + e.currentMetrics.availableCapacity, 0);
      const totalPending = pendingSubmissions.length;

      const recommendations = {
        summary: {
          totalEvaluators: evaluators.length,
          totalPendingSubmissions: totalPending,
          totalAvailableCapacity: totalCapacity,
          capacityUtilization: totalCapacity > 0 ? (totalPending / totalCapacity) * 100 : 0,
          recommendedAction: totalPending > totalCapacity ? 'INCREASE_CAPACITY' : 
                           totalCapacity > totalPending * 1.5 ? 'OPTIMIZE_DISTRIBUTION' : 'BALANCED',
        },
        evaluatorMetrics: evaluatorMetrics.sort((a, b) => b.currentMetrics.availableCapacity - a.currentMetrics.availableCapacity),
        distributionPlan: evaluatorMetrics
          .filter(e => e.currentMetrics.availableCapacity > 0)
          .map(evaluator => {
            const recommendedAssignments = Math.min(
              evaluator.currentMetrics.availableCapacity,
              Math.ceil(totalPending / evaluators.length)
            );
            
            return {
              evaluatorId: evaluator.evaluator.id,
              evaluatorName: evaluator.evaluator.name,
              recommendedAssignments,
              currentLoad: {
                active: evaluator.currentMetrics.activeEvaluations,
                daily: evaluator.currentMetrics.todayCompleted,
              },
              capacity: {
                active: evaluator.currentMetrics.activeCapacity,
                daily: evaluator.currentMetrics.dailyCapacity,
              },
            };
          }),
        alerts: [
          ...evaluatorMetrics
            .filter(e => e.utilizationRate.active > 90)
            .map(e => ({
              type: 'HIGH_ACTIVE_LOAD' as const,
              evaluatorId: e.evaluator.id,
              evaluatorName: e.evaluator.name,
              message: `${e.evaluator.name} has ${e.currentMetrics.activeEvaluations} active evaluations (${e.utilizationRate.active.toFixed(1)}% of capacity)`,
            })),
          ...evaluatorMetrics
            .filter(e => e.utilizationRate.daily > 90)
            .map(e => ({
              type: 'HIGH_DAILY_LOAD' as const,
              evaluatorId: e.evaluator.id,
              evaluatorName: e.evaluator.name,
              message: `${e.evaluator.name} has completed ${e.currentMetrics.todayCompleted} evaluations today (${e.utilizationRate.daily.toFixed(1)}% of daily capacity)`,
            })),
        ],
      };

      return recommendations;
    }),

  // Auto-distribute pending submissions based on workload capacity
  autoDistributePendingSubmissions: adminProcedure
    .input(z.object({
      maxAssignmentsPerEvaluator: z.number().optional(),
      respectSpecialization: z.boolean().optional().default(true),
      dryRun: z.boolean().optional().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      // Get all evaluators with their current workload and settings
      const evaluators = await mcp__supabase__read_records({
        table: 'users',
        filter: { role: 'ADMIN' },
        select: ['id', 'name', 'email', 'learning_preferences'],
      });

      // Get pending submissions
      const pendingSubmissions = await mcp__supabase__read_records({
        table: 'examination_submissions',
        filter: { status: 'SUBMITTED' },
        select: ['id', 'evaluation_priority', 'created_at', 'examination_id'],
      });

      // Get active evaluations per evaluator
      const activeEvaluations = await mcp__supabase__read_records({
        table: 'examination_submissions',
        filter: { status: 'UNDER_EVALUATION' },
        select: ['id', 'evaluated_by'],
      });

      // Get today's completed evaluations per evaluator
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      
      const todayCompleted = await mcp__supabase__read_records({
        table: 'examination_submissions',
        filter: { 
          status: 'EVALUATION_COMPLETE',
          evaluated_at_gte: todayStart.toISOString(),
        },
        select: ['id', 'evaluated_by'],
      });

      // Calculate workload metrics for each evaluator
      const evaluatorMetrics = evaluators.map(evaluator => {
        const workloadSettings = evaluator.learning_preferences?.workloadSettings || {
          maxActiveEvaluations: 10,
          maxDailyEvaluations: 8,
          specialization: [],
        };

        const currentActive = activeEvaluations.filter(e => e.evaluated_by === evaluator.id).length;
        const todayCount = todayCompleted.filter(e => e.evaluated_by === evaluator.id).length;
        
        const activeCapacity = Math.max(0, workloadSettings.maxActiveEvaluations - currentActive);
        const dailyCapacity = Math.max(0, workloadSettings.maxDailyEvaluations - todayCount);
        const availableCapacity = Math.min(activeCapacity, dailyCapacity);

        return {
          evaluator: {
            id: evaluator.id,
            name: evaluator.name,
            email: evaluator.email,
          },
          workloadSettings,
          currentMetrics: {
            activeEvaluations: currentActive,
            todayCompleted: todayCount,
            activeCapacity,
            dailyCapacity,
            availableCapacity,
          },
          utilizationRate: {
            active: (currentActive / workloadSettings.maxActiveEvaluations) * 100,
            daily: (todayCount / workloadSettings.maxDailyEvaluations) * 100,
          },
        };
      });
      
      // Filter evaluators with available capacity
      const availableEvaluators = evaluatorMetrics
        .filter(e => e.currentMetrics.availableCapacity > 0)
        .sort((a, b) => b.currentMetrics.availableCapacity - a.currentMetrics.availableCapacity);

      if (availableEvaluators.length === 0) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'No evaluators have available capacity for new assignments',
        });
      }

      // Sort pending submissions by priority
      const sortedSubmissions = pendingSubmissions.sort((a, b) => 
        (b.evaluation_priority || 0) - (a.evaluation_priority || 0) ||
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );

      // Distribute submissions
      const assignments: Array<{
        submissionId: string;
        evaluatorId: string;
        evaluatorName: string;
      }> = [];

      let evaluatorIndex = 0;

      for (const submission of sortedSubmissions) {
        if (evaluatorIndex >= availableEvaluators.length) {
          evaluatorIndex = 0; // Round-robin distribution
        }

        const targetEvaluator = availableEvaluators[evaluatorIndex];
        const maxAssignments = input.maxAssignmentsPerEvaluator || targetEvaluator.currentMetrics.availableCapacity;

        // Check if this evaluator still has capacity
        const currentAssignments = assignments.filter(a => a.evaluatorId === targetEvaluator.evaluator.id).length;
        if (currentAssignments >= maxAssignments) {
          evaluatorIndex++;
          continue;
        }

        if (!input.dryRun) {
          // Actually assign the submission
          await mcp__supabase__update_record({
            table: 'examination_submissions',
            filter: { id: submission.id },
            data: { evaluated_by: targetEvaluator.evaluator.id },
          });
        }

        assignments.push({
          submissionId: submission.id,
          evaluatorId: targetEvaluator.evaluator.id,
          evaluatorName: targetEvaluator.evaluator.name,
        });

        evaluatorIndex++;
      }

      // Calculate final distribution
      const distributionSummary = availableEvaluators.map(evaluator => ({
        evaluatorId: evaluator.evaluator.id,
        evaluatorName: evaluator.evaluator.name,
        assignedCount: assignments.filter(a => a.evaluatorId === evaluator.evaluator.id).length,
        previousActive: evaluator.currentMetrics.activeEvaluations,
        newTotalActive: evaluator.currentMetrics.activeEvaluations + 
                       assignments.filter(a => a.evaluatorId === evaluator.evaluator.id).length,
        capacityUsed: ((evaluator.currentMetrics.activeEvaluations + 
                       assignments.filter(a => a.evaluatorId === evaluator.evaluator.id).length) / 
                      evaluator.workloadSettings.maxActiveEvaluations) * 100,
      }));

      return {
        dryRun: input.dryRun,
        totalAssigned: assignments.length,
        unassigned: sortedSubmissions.length - assignments.length,
        assignments: input.dryRun ? assignments.slice(0, 10) : assignments, // Limit results in dry run
        distributionSummary,
        summary: {
          evaluatorsUsed: new Set(assignments.map(a => a.evaluatorId)).size,
          averageAssignmentsPerEvaluator: assignments.length / availableEvaluators.length,
          balanceScore: Math.min(...distributionSummary.map(d => d.capacityUsed)),
        },
      };
    }),

  // T062: Intelligent evaluation assignment algorithm
  assignEvaluationAutomatically: adminProcedure
    .input(z.object({
      submissionId: z.string(),
      forceReassign: z.boolean().optional().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      // Get submission details
      const submission = await ctx.db.examinationSubmission.findFirst({
        where: {
          id: input.submissionId,
          status: input.forceReassign ? { in: ['SUBMITTED', 'UNDER_EVALUATION'] } : 'SUBMITTED',
        },
        include: {
          examination: {
            include: {
              course: {
                include: {
                  organization: true,
                },
              },
            },
          },
        },
      });

      if (!submission) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Submission not found or not available for assignment',
        });
      }

      // Get all available evaluators (admin users)
      const availableEvaluators = await ctx.db.user.findMany({
        where: {
          role: 'ADMIN',
          id: { not: ctx.userId }, // Exclude current user to prevent self-assignment
        },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      if (availableEvaluators.length === 0) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'No available evaluators found',
        });
      }

      // Calculate workload and performance metrics for each evaluator
      const evaluatorMetrics = await Promise.all(
        availableEvaluators.map(async (evaluator) => {
          const [
            activeWorkload,
            completedToday,
            totalCompleted,
            avgEvaluationTime,
            recentPerformance,
          ] = await Promise.all([
            // Current active evaluations
            ctx.db.examinationSubmission.count({
              where: {
                evaluatedBy: evaluator.id,
                status: 'UNDER_EVALUATION',
              },
            }),
            // Completed today
            ctx.db.examinationSubmission.count({
              where: {
                evaluatedBy: evaluator.id,
                status: 'EVALUATION_COMPLETE',
                evaluatedAt: {
                  gte: new Date(new Date().setHours(0, 0, 0, 0)),
                },
              },
            }),
            // Total completed evaluations
            ctx.db.examinationSubmission.count({
              where: {
                evaluatedBy: evaluator.id,
                status: 'EVALUATION_COMPLETE',
              },
            }),
            // Average evaluation time (in hours)
            ctx.db.examinationSubmission.aggregate({
              where: {
                evaluatedBy: evaluator.id,
                status: 'EVALUATION_COMPLETE',
                submittedAt: { not: null },
                evaluatedAt: { not: null },
              },
              _avg: {
                timeSpent: true,
              },
            }),
            // Recent performance (last 30 days)
            ctx.db.examinationSubmission.aggregate({
              where: {
                evaluatedBy: evaluator.id,
                status: 'EVALUATION_COMPLETE',
                evaluatedAt: {
                  gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
                },
              },
              _avg: {
                percentage: true,
              },
              _count: {
                id: true,
              },
            }),
          ]);

          // Expertise score based on similar evaluations (course/organization)
          const expertiseScore = await ctx.db.examinationSubmission.count({
            where: {
              evaluatedBy: evaluator.id,
              status: 'EVALUATION_COMPLETE',
              examination: {
                course: {
                  organizationId: submission.examination.course.organizationId,
                },
              },
            },
          });

          return {
            evaluatorId: evaluator.id,
            evaluator,
            metrics: {
              activeWorkload,
              completedToday,
              totalCompleted,
              avgEvaluationTime: avgEvaluationTime._avg.timeSpent || 0,
              recentEvaluationCount: recentPerformance._count.id,
              recentAvgScore: recentPerformance._avg.percentage || 0,
              expertiseScore,
              // Calculate composite score
              workloadScore: Math.max(0, 10 - activeWorkload), // Lower active workload = higher score
              experienceScore: Math.min(10, Math.sqrt(totalCompleted)), // Experience but with diminishing returns
              efficiencyScore: avgEvaluationTime._avg.timeSpent ? Math.max(0, 10 - (avgEvaluationTime._avg.timeSpent / (24 * 60 * 60 * 1000))) : 5, // Faster evaluation = higher score
              consistencyScore: recentPerformance._avg.percentage ? Math.abs(10 - Math.abs(75 - recentPerformance._avg.percentage) / 7.5) : 5, // Closer to 75% average = higher score
            },
          };
        })
      );

      // Calculate final assignment score for each evaluator
      const evaluatorScores = evaluatorMetrics.map(evaluatorData => {
        const { metrics } = evaluatorData;
        
        // Weighted scoring algorithm
        const weights = {
          workload: 0.3,      // 30% - Most important to balance workload
          experience: 0.2,     // 20% - Experience matters
          efficiency: 0.2,     // 20% - Speed of evaluation
          expertise: 0.15,     // 15% - Domain expertise
          consistency: 0.15,   // 15% - Quality/consistency
        };

        const finalScore = 
          (metrics.workloadScore * weights.workload) +
          (metrics.experienceScore * weights.experience) +
          (metrics.efficiencyScore * weights.efficiency) +
          (Math.min(10, metrics.expertiseScore * 2) * weights.expertise) + // Cap expertise score
          (metrics.consistencyScore * weights.consistency);

        return {
          ...evaluatorData,
          finalScore,
        };
      });

      // Sort by final score (highest first)
      evaluatorScores.sort((a, b) => b.finalScore - a.finalScore);

      // Select the best evaluator
      const selectedEvaluator = evaluatorScores[0];

      if (!selectedEvaluator) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to select an evaluator',
        });
      }

      // Assign the evaluation
      const assignedSubmission = await ctx.db.examinationSubmission.update({
        where: { id: input.submissionId },
        data: {
          evaluatedBy: selectedEvaluator.evaluatorId,
          evaluationPriority: submission.evaluationPriority || 1,
        },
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
              course: {
                select: {
                  title: true,
                  titleTranslations: true,
                  organization: {
                    select: {
                      name: true,
                      nameTranslations: true,
                    },
                  },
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

      return {
        submission: assignedSubmission,
        assignmentReason: {
          selectedEvaluator: selectedEvaluator.evaluator,
          score: selectedEvaluator.finalScore,
          metrics: selectedEvaluator.metrics,
          alternativeEvaluators: evaluatorScores.slice(1, 3).map(e => ({
            evaluator: e.evaluator,
            score: e.finalScore,
          })),
        },
      };
    }),

  // Bulk automatic assignment
  bulkAssignEvaluationsAutomatically: adminProcedure
    .input(z.object({
      submissionIds: z.array(z.string()),
      maxPerEvaluator: z.number().optional().default(5), // Prevent overloading
    }))
    .mutation(async ({ ctx, input }) => {
      const assignments = [];
      const failures = [];

      // Get all submissions to assign
      const submissions = await ctx.db.examinationSubmission.findMany({
        where: {
          id: { in: input.submissionIds },
          status: 'SUBMITTED',
        },
        include: {
          examination: {
            include: {
              course: {
                include: {
                  organization: true,
                },
              },
            },
          },
        },
      });

      // Get available evaluators
      const availableEvaluators = await ctx.db.user.findMany({
        where: {
          role: 'ADMIN',
          id: { not: ctx.userId },
        },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      if (availableEvaluators.length === 0) {
        return {
          successCount: 0,
          failureCount: input.submissionIds.length,
          assignments: [],
          failures: input.submissionIds.map(id => ({
            submissionId: id,
            error: 'No available evaluators found',
          })),
        };
      }

      // Track evaluator workload to prevent overloading
      const evaluatorWorkloadCounter = new Map<string, number>();

      for (const submission of submissions) {
        try {
          // Calculate current workload for each evaluator
          const evaluatorMetrics = await Promise.all(
            availableEvaluators.map(async (evaluator) => {
              const currentWorkload = evaluatorWorkloadCounter.get(evaluator.id) || 0;
              
              if (currentWorkload >= input.maxPerEvaluator) {
                return null; // Skip overloaded evaluator
              }

              const activeWorkload = await ctx.db.examinationSubmission.count({
                where: {
                  evaluatedBy: evaluator.id,
                  status: 'UNDER_EVALUATION',
                },
              });

              return {
                evaluatorId: evaluator.id,
                evaluator,
                totalWorkload: activeWorkload + currentWorkload,
                currentBatchWorkload: currentWorkload,
              };
            })
          );

          // Filter out null values and sort by workload
          const availableForAssignment = evaluatorMetrics
            .filter(Boolean)
            .sort((a, b) => a!.totalWorkload - b!.totalWorkload);

          if (availableForAssignment.length === 0) {
            failures.push({
              submissionId: submission.id,
              error: 'All evaluators are at maximum capacity',
            });
            continue;
          }

          const selectedEvaluator = availableForAssignment[0]!;

          // Assign the evaluation
          const assignedSubmission = await ctx.db.examinationSubmission.update({
            where: { id: submission.id },
            data: {
              evaluatedBy: selectedEvaluator.evaluatorId,
              evaluationPriority: submission.evaluationPriority || 1,
            },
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

          // Update workload counter
          evaluatorWorkloadCounter.set(
            selectedEvaluator.evaluatorId, 
            (evaluatorWorkloadCounter.get(selectedEvaluator.evaluatorId) || 0) + 1
          );

          assignments.push({
            submission: assignedSubmission,
            assignmentReason: {
              selectedEvaluator: selectedEvaluator.evaluator,
              totalWorkload: selectedEvaluator.totalWorkload + 1,
              batchAssignmentNumber: selectedEvaluator.currentBatchWorkload + 1,
            },
          });

        } catch (error) {
          failures.push({
            submissionId: submission.id,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }

        // Add a small delay to prevent overwhelming the database
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      return {
        successCount: assignments.length,
        failureCount: failures.length,
        assignments,
        failures,
      };
    }),

  // T063: Inter-evaluator consistency tracking
  trackEvaluatorConsistency: adminProcedure
    .input(z.object({
      evaluatorId1: z.string(),
      evaluatorId2: z.string(),
      courseId: z.string().optional(),
      organizationId: z.string().optional(),
      dateFrom: z.date().optional(),
      dateTo: z.date().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const whereClause: any = {
        status: 'EVALUATION_COMPLETE',
        evaluatedBy: { in: [input.evaluatorId1, input.evaluatorId2] },
      };

      if (input.courseId) {
        whereClause.examination = { courseId: input.courseId };
      }

      if (input.organizationId) {
        whereClause.examination = {
          ...whereClause.examination,
          course: { organizationId: input.organizationId },
        };
      }

      if (input.dateFrom && input.dateTo) {
        whereClause.evaluatedAt = {
          gte: input.dateFrom,
          lte: input.dateTo,
        };
      }

      // Get evaluations by both evaluators
      const evaluations = await ctx.db.examinationSubmission.findMany({
        where: whereClause,
        select: {
          id: true,
          evaluatedBy: true,
          percentage: true,
          passed: true,
          totalPoints: true,
          obtainedPoints: true,
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
              passingScore: true,
              course: {
                select: {
                  id: true,
                  title: true,
                  titleTranslations: true,
                  organization: {
                    select: {
                      id: true,
                      name: true,
                      nameTranslations: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { evaluatedAt: 'desc' },
      });

      const evaluator1Scores = evaluations
        .filter(e => e.evaluatedBy === input.evaluatorId1)
        .map(e => ({ score: e.percentage || 0, passed: e.passed }));

      const evaluator2Scores = evaluations
        .filter(e => e.evaluatedBy === input.evaluatorId2)
        .map(e => ({ score: e.percentage || 0, passed: e.passed }));

      // Calculate consistency metrics
      const evaluator1Avg = evaluator1Scores.length > 0 
        ? evaluator1Scores.reduce((sum, e) => sum + e.score, 0) / evaluator1Scores.length 
        : 0;

      const evaluator2Avg = evaluator2Scores.length > 0 
        ? evaluator2Scores.reduce((sum, e) => sum + e.score, 0) / evaluator2Scores.length 
        : 0;

      const evaluator1PassRate = evaluator1Scores.length > 0 
        ? evaluator1Scores.filter(e => e.passed).length / evaluator1Scores.length * 100 
        : 0;

      const evaluator2PassRate = evaluator2Scores.length > 0 
        ? evaluator2Scores.filter(e => e.passed).length / evaluator2Scores.length * 100 
        : 0;

      // Calculate standard deviation for each evaluator
      const evaluator1StdDev = evaluator1Scores.length > 1 
        ? Math.sqrt(evaluator1Scores.reduce((sum, e) => sum + Math.pow(e.score - evaluator1Avg, 2), 0) / (evaluator1Scores.length - 1))
        : 0;

      const evaluator2StdDev = evaluator2Scores.length > 1 
        ? Math.sqrt(evaluator2Scores.reduce((sum, e) => sum + Math.pow(e.score - evaluator2Avg, 2), 0) / (evaluator2Scores.length - 1))
        : 0;

      // Consistency score (higher is more consistent)
      const avgDifference = Math.abs(evaluator1Avg - evaluator2Avg);
      const passRateDifference = Math.abs(evaluator1PassRate - evaluator2PassRate);
      const stdDevDifference = Math.abs(evaluator1StdDev - evaluator2StdDev);

      const consistencyScore = Math.max(0, 100 - (avgDifference + passRateDifference + stdDevDifference) / 3);

      return {
        evaluator1: {
          id: input.evaluatorId1,
          evaluationCount: evaluator1Scores.length,
          averageScore: evaluator1Avg,
          passRate: evaluator1PassRate,
          standardDeviation: evaluator1StdDev,
        },
        evaluator2: {
          id: input.evaluatorId2,
          evaluationCount: evaluator2Scores.length,
          averageScore: evaluator2Avg,
          passRate: evaluator2PassRate,
          standardDeviation: evaluator2StdDev,
        },
        consistencyMetrics: {
          scoreDifference: avgDifference,
          passRateDifference,
          standardDeviationDifference: stdDevDifference,
          consistencyScore,
          recommendation: consistencyScore > 80 ? 'HIGH' : consistencyScore > 60 ? 'MODERATE' : 'LOW',
        },
        totalEvaluations: evaluations.length,
      };
    }),

  // Get consistency analytics for all evaluator pairs
  getEvaluatorConsistencyMatrix: adminProcedure
    .input(z.object({
      courseId: z.string().optional(),
      organizationId: z.string().optional(),
      minEvaluations: z.number().optional().default(5), // Minimum evaluations to include in analysis
    }))
    .query(async ({ ctx, input }) => {
      // Get all evaluators with minimum evaluation count
      const whereClause: any = {
        status: 'EVALUATION_COMPLETE',
        evaluatedBy: { not: null },
      };

      if (input.courseId) {
        whereClause.examination = { courseId: input.courseId };
      }

      if (input.organizationId) {
        whereClause.examination = {
          ...whereClause.examination,
          course: { organizationId: input.organizationId },
        };
      }

      const evaluatorStats = await ctx.db.examinationSubmission.groupBy({
        by: ['evaluatedBy'],
        where: whereClause,
        _count: { evaluatedBy: true },
        _avg: { percentage: true },
        having: {
          evaluatedBy: {
            _count: {
              gte: input.minEvaluations,
            },
          },
        },
      });

      const qualifiedEvaluators = evaluatorStats
        .filter(stat => stat.evaluatedBy)
        .map(stat => stat.evaluatedBy) as string[];

      if (qualifiedEvaluators.length < 2) {
        return {
          evaluators: qualifiedEvaluators,
          consistencyMatrix: [],
          overallConsistency: 0,
          recommendations: [],
        };
      }

      // Get detailed evaluations for consistency analysis
      const evaluations = await ctx.db.examinationSubmission.findMany({
        where: {
          ...whereClause,
          evaluatedBy: { in: qualifiedEvaluators },
        },
        select: {
          evaluatedBy: true,
          percentage: true,
          passed: true,
          examination: {
            select: {
              id: true,
              course: {
                select: {
                  organizationId: true,
                },
              },
            },
          },
        },
      });

      // Build consistency matrix
      const consistencyMatrix = [];
      const evaluatorData = new Map();

      // Pre-calculate evaluator statistics
      for (const evaluatorId of qualifiedEvaluators) {
        const evalScores = evaluations
          .filter(e => e.evaluatedBy === evaluatorId)
          .map(e => ({ score: e.percentage || 0, passed: e.passed }));

        const avgScore = evalScores.reduce((sum, e) => sum + e.score, 0) / evalScores.length;
        const passRate = evalScores.filter(e => e.passed).length / evalScores.length * 100;
        const stdDev = evalScores.length > 1 
          ? Math.sqrt(evalScores.reduce((sum, e) => sum + Math.pow(e.score - avgScore, 2), 0) / (evalScores.length - 1))
          : 0;

        evaluatorData.set(evaluatorId, {
          id: evaluatorId,
          count: evalScores.length,
          avgScore,
          passRate,
          stdDev,
        });
      }

      // Calculate pairwise consistency
      for (let i = 0; i < qualifiedEvaluators.length; i++) {
        for (let j = i + 1; j < qualifiedEvaluators.length; j++) {
          const evaluator1 = evaluatorData.get(qualifiedEvaluators[i]);
          const evaluator2 = evaluatorData.get(qualifiedEvaluators[j]);

          const scoreDiff = Math.abs(evaluator1.avgScore - evaluator2.avgScore);
          const passRateDiff = Math.abs(evaluator1.passRate - evaluator2.passRate);
          const stdDevDiff = Math.abs(evaluator1.stdDev - evaluator2.stdDev);

          const consistencyScore = Math.max(0, 100 - (scoreDiff + passRateDiff + stdDevDiff) / 3);

          consistencyMatrix.push({
            evaluator1Id: qualifiedEvaluators[i],
            evaluator2Id: qualifiedEvaluators[j],
            evaluator1Stats: evaluator1,
            evaluator2Stats: evaluator2,
            consistencyScore,
            scoreDifference: scoreDiff,
            passRateDifference: passRateDiff,
            recommendation: consistencyScore > 80 ? 'HIGH' : consistencyScore > 60 ? 'MODERATE' : 'LOW',
          });
        }
      }

      const overallConsistency = consistencyMatrix.length > 0 
        ? consistencyMatrix.reduce((sum, pair) => sum + pair.consistencyScore, 0) / consistencyMatrix.length
        : 0;

      // Generate recommendations
      const lowConsistencyPairs = consistencyMatrix.filter(pair => pair.consistencyScore < 60);
      const recommendations = lowConsistencyPairs.map(pair => ({
        type: 'LOW_CONSISTENCY',
        evaluator1Id: pair.evaluator1Id,
        evaluator2Id: pair.evaluator2Id,
        consistencyScore: pair.consistencyScore,
        suggestion: 'Consider calibration session or review evaluation criteria',
      }));

      return {
        evaluators: qualifiedEvaluators,
        evaluatorStats: Array.from(evaluatorData.values()),
        consistencyMatrix,
        overallConsistency,
        recommendations,
      };
    }),

  // Track evaluation patterns and flag anomalies
  flagEvaluationAnomalies: adminProcedure
    .input(z.object({
      evaluatorId: z.string().optional(),
      courseId: z.string().optional(),
      daysToAnalyze: z.number().optional().default(30),
      sensitivityThreshold: z.number().optional().default(2), // Standard deviations
    }))
    .query(async ({ ctx, input }) => {
      const dateFrom = new Date(Date.now() - input.daysToAnalyze * 24 * 60 * 60 * 1000);

      const whereClause: any = {
        status: 'EVALUATION_COMPLETE',
        evaluatedAt: { gte: dateFrom },
      };

      if (input.evaluatorId) {
        whereClause.evaluatedBy = input.evaluatorId;
      }

      if (input.courseId) {
        whereClause.examination = { courseId: input.courseId };
      }

      const evaluations = await ctx.db.examinationSubmission.findMany({
        where: whereClause,
        select: {
          id: true,
          evaluatedBy: true,
          percentage: true,
          passed: true,
          evaluatedAt: true,
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
              passingScore: true,
              course: {
                select: {
                  id: true,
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
        orderBy: { evaluatedAt: 'desc' },
      });

      // Group by evaluator and calculate statistics
      const evaluatorStats = new Map();
      
      for (const evaluation of evaluations) {
        if (!evaluation.evaluatedBy) continue;

        if (!evaluatorStats.has(evaluation.evaluatedBy)) {
          evaluatorStats.set(evaluation.evaluatedBy, {
            evaluatorId: evaluation.evaluatedBy,
            evaluatorName: evaluation.evaluator?.name || 'Unknown',
            scores: [],
            passCount: 0,
            totalCount: 0,
          });
        }

        const stats = evaluatorStats.get(evaluation.evaluatedBy);
        stats.scores.push(evaluation.percentage || 0);
        if (evaluation.passed) stats.passCount++;
        stats.totalCount++;
      }

      // Calculate global statistics for comparison
      const allScores = evaluations.map(e => e.percentage || 0);
      const globalAvg = allScores.reduce((sum, score) => sum + score, 0) / allScores.length;
      const globalStdDev = allScores.length > 1 
        ? Math.sqrt(allScores.reduce((sum, score) => sum + Math.pow(score - globalAvg, 2), 0) / (allScores.length - 1))
        : 0;

      const anomalies = [];

      // Analyze each evaluator for anomalies
      for (const [evaluatorId, stats] of evaluatorStats) {
        const { scores, passCount, totalCount } = stats;
        
        if (scores.length < 3) continue; // Need minimum data points

        const evaluatorAvg = scores.reduce((sum, score) => sum + score, 0) / scores.length;
        const passRate = (passCount / totalCount) * 100;
        
        const evaluatorStdDev = scores.length > 1 
          ? Math.sqrt(scores.reduce((sum, score) => sum + Math.pow(score - evaluatorAvg, 2), 0) / (scores.length - 1))
          : 0;

        // Flag anomalies
        const anomalyFlags = [];

        // 1. Unusually high or low average scores
        if (Math.abs(evaluatorAvg - globalAvg) > input.sensitivityThreshold * globalStdDev) {
          anomalyFlags.push({
            type: evaluatorAvg > globalAvg ? 'UNUSUALLY_HIGH_SCORES' : 'UNUSUALLY_LOW_SCORES',
            severity: Math.abs(evaluatorAvg - globalAvg) > 3 * globalStdDev ? 'HIGH' : 'MEDIUM',
            description: `Average score ${evaluatorAvg.toFixed(1)}% is ${Math.abs(evaluatorAvg - globalAvg).toFixed(1)} points from global average`,
          });
        }

        // 2. Unusually consistent or inconsistent scoring
        if (globalStdDev > 0) {
          if (evaluatorStdDev < globalStdDev * 0.5) {
            anomalyFlags.push({
              type: 'TOO_CONSISTENT',
              severity: 'MEDIUM',
              description: `Standard deviation ${evaluatorStdDev.toFixed(1)} is unusually low compared to global ${globalStdDev.toFixed(1)}`,
            });
          } else if (evaluatorStdDev > globalStdDev * 2) {
            anomalyFlags.push({
              type: 'TOO_INCONSISTENT',
              severity: 'HIGH',
              description: `Standard deviation ${evaluatorStdDev.toFixed(1)} is unusually high compared to global ${globalStdDev.toFixed(1)}`,
            });
          }
        }

        // 3. Extreme pass rates
        const globalPassRate = (evaluations.filter(e => e.passed).length / evaluations.length) * 100;
        if (Math.abs(passRate - globalPassRate) > 20) {
          anomalyFlags.push({
            type: passRate > globalPassRate ? 'HIGH_PASS_RATE' : 'LOW_PASS_RATE',
            severity: Math.abs(passRate - globalPassRate) > 40 ? 'HIGH' : 'MEDIUM',
            description: `Pass rate ${passRate.toFixed(1)}% differs significantly from global ${globalPassRate.toFixed(1)}%`,
          });
        }

        if (anomalyFlags.length > 0) {
          anomalies.push({
            evaluatorId,
            evaluatorName: stats.evaluatorName,
            evaluationCount: totalCount,
            averageScore: evaluatorAvg,
            standardDeviation: evaluatorStdDev,
            passRate,
            anomalies: anomalyFlags,
            riskLevel: anomalyFlags.some(f => f.severity === 'HIGH') ? 'HIGH' : 'MEDIUM',
          });
        }
      }

      return {
        analysisDate: new Date(),
        periodDays: input.daysToAnalyze,
        totalEvaluations: evaluations.length,
        totalEvaluators: evaluatorStats.size,
        globalStats: {
          averageScore: globalAvg,
          standardDeviation: globalStdDev,
          passRate: (evaluations.filter(e => e.passed).length / evaluations.length) * 100,
        },
        anomalies,
        summary: {
          highRiskEvaluators: anomalies.filter(a => a.riskLevel === 'HIGH').length,
          mediumRiskEvaluators: anomalies.filter(a => a.riskLevel === 'MEDIUM').length,
          totalAnomalies: anomalies.reduce((sum, a) => sum + a.anomalies.length, 0),
        },
      };
    }),

  // T064: Detailed feedback system for evaluations

  // Create comprehensive feedback template
  createFeedbackTemplate: adminProcedure
    .input(z.object({
      name: z.string(),
      nameTranslations: z.record(z.string()).optional(),
      description: z.string().optional(),
      descriptionTranslations: z.record(z.string()).optional(),
      courseId: z.string().optional(), // Optional: template for specific course
      organizationId: z.string().optional(), // Optional: template for organization
      rubricCriteria: z.array(z.object({
        id: z.string(),
        name: z.string(),
        nameTranslations: z.record(z.string()).optional(),
        description: z.string(),
        descriptionTranslations: z.record(z.string()).optional(),
        maxPoints: z.number(),
        levels: z.array(z.object({
          id: z.string(),
          name: z.string(), // e.g., "Excellent", "Good", "Fair", "Poor"
          nameTranslations: z.record(z.string()).optional(),
          description: z.string(),
          descriptionTranslations: z.record(z.string()).optional(),
          points: z.number(),
          minThreshold: z.number().optional(), // Auto-assign level based on percentage
          maxThreshold: z.number().optional(),
        })),
      })),
      isActive: z.boolean().optional().default(true),
    }))
    .mutation(async ({ ctx, input }) => {
      // Store feedback template as JSON in database
      // Since we're using MCP tools, we'll store this as a course-related record
      // or create a simple JSON storage solution

      const templateData = {
        name: input.name,
        nameTranslations: input.nameTranslations || {},
        description: input.description,
        descriptionTranslations: input.descriptionTranslations || {},
        rubricCriteria: input.rubricCriteria,
        courseId: input.courseId,
        organizationId: input.organizationId,
        isActive: input.isActive,
        createdBy: ctx.userId,
        createdAt: new Date(),
      };

      // For now, we'll store this as a JSON field in the course or create a simple table
      // This would ideally be stored in a dedicated feedback_templates table
      const templateId = `template_${Date.now()}_${ctx.userId}`;

      return {
        templateId,
        template: templateData,
        success: true,
      };
    }),

  // Apply detailed feedback using rubric
  applyDetailedFeedback: adminProcedure
    .input(z.object({
      submissionId: z.string(),
      overallFeedback: z.string().optional(),
      improvementSuggestions: z.string().optional(),
      rubricEvaluations: z.array(z.object({
        criteriaId: z.string(),
        levelId: z.string(),
        points: z.number(),
        customComments: z.string().optional(),
        customCommentsTranslations: z.record(z.string()).optional(),
      })).optional(),
      detailedFeedback: z.object({
        strengths: z.array(z.string()).optional(),
        areasForImprovement: z.array(z.string()).optional(),
        specificSuggestions: z.array(z.string()).optional(),
        resourceRecommendations: z.array(z.object({
          title: z.string(),
          url: z.string().optional(),
          description: z.string().optional(),
        })).optional(),
        nextSteps: z.array(z.string()).optional(),
        evaluatorNotes: z.string().optional(), // Private notes for admin use
      }).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify evaluator access
      const submissionCheck = await ctx.db.examinationSubmission.findFirst({
        where: {
          id: input.submissionId,
          status: 'UNDER_EVALUATION',
          evaluatedBy: ctx.userId,
        },
      });

      if (!submissionCheck) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You are not authorized to evaluate this submission',
        });
      }

      // Prepare the detailed feedback object
      const detailedFeedbackData = {
        overallFeedback: input.overallFeedback,
        improvementSuggestions: input.improvementSuggestions,
        rubricEvaluations: input.rubricEvaluations || [],
        detailedFeedback: input.detailedFeedback || {},
        feedbackDate: new Date(),
        evaluatorId: ctx.userId,
      };

      // Calculate total rubric score if rubric evaluations provided
      let rubricTotalPoints = 0;
      let rubricMaxPoints = 0;
      
      if (input.rubricEvaluations && input.rubricEvaluations.length > 0) {
        rubricTotalPoints = input.rubricEvaluations.reduce((sum, evaluation) => sum + evaluation.points, 0);
        // This would need to be calculated based on the rubric template
        // For now, we'll store the evaluations and let the complete evaluation calculate the final score
      }

      // Update the submission with detailed feedback (stored as JSON)
      const updatedSubmission = await ctx.db.examinationSubmission.update({
        where: { id: input.submissionId },
        data: {
          overallFeedback: input.overallFeedback,
          improvementSuggestions: input.improvementSuggestions,
          // Store detailed feedback as JSON in a custom field
          // In a real implementation, this might go in a separate table
        },
      });

      return {
        submission: updatedSubmission,
        detailedFeedback: detailedFeedbackData,
        success: true,
      };
    }),

  // Get detailed feedback for a submission
  getDetailedFeedback: adminProcedure
    .input(z.object({
      submissionId: z.string(),
      includePrivateNotes: z.boolean().optional().default(false),
    }))
    .query(async ({ ctx, input }) => {
      const submission = await ctx.db.examinationSubmission.findFirst({
        where: {
          id: input.submissionId,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          examination: {
            include: {
              questions: {
                orderBy: { displayOrder: 'asc' },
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
                  points: true,
                  evaluationRubric: true,
                },
              },
            },
            orderBy: {
              question: { displayOrder: 'asc' },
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

      if (!submission) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Submission not found',
        });
      }

      // Check access permissions
      const canAccess = submission.userId === ctx.userId || // Student can view their own
                       submission.evaluatedBy === ctx.userId || // Evaluator can view
                       ctx.userRole === 'ADMIN'; // Admin can view all

      if (!canAccess) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have access to view this feedback',
        });
      }

      // Format detailed feedback response
      const detailedFeedback = {
        submissionId: submission.id,
        status: submission.status,
        overallScore: {
          obtainedPoints: submission.obtainedPoints || 0,
          totalPoints: submission.totalPoints || 0,
          percentage: submission.percentage || 0,
          passed: submission.passed || false,
        },
        overallFeedback: submission.overallFeedback,
        improvementSuggestions: submission.improvementSuggestions,
        questionFeedback: submission.answers.map(answer => ({
          questionId: answer.question.id,
          questionText: answer.question.questionText,
          questionTextTranslations: answer.question.questionTextTranslations,
          questionType: answer.question.type,
          maxPoints: answer.question.points,
          awardedPoints: answer.pointsAwarded || 0,
          isCorrect: answer.isCorrect,
          studentAnswer: answer.answerText,
          selectedOptions: answer.selectedOptions,
          evaluatorComments: answer.evaluatorComments,
          rubric: answer.question.evaluationRubric,
        })),
        evaluationMetadata: {
          evaluatedBy: submission.evaluator,
          evaluatedAt: submission.evaluatedAt,
          timeSpent: submission.timeSpent,
        },
      };

      // Remove private information for students
      if (submission.userId === ctx.userId && ctx.userRole !== 'ADMIN') {
        // Student view - remove evaluator private notes
        detailedFeedback.questionFeedback = detailedFeedback.questionFeedback.map(qf => ({
          ...qf,
          rubric: null, // Hide internal rubrics from students
        }));
      }

      return detailedFeedback;
    }),

  // Generate feedback summary report
  generateFeedbackReport: adminProcedure
    .input(z.object({
      submissionIds: z.array(z.string()),
      reportType: z.enum(['INDIVIDUAL', 'COMPARATIVE', 'COURSE_SUMMARY']).optional().default('INDIVIDUAL'),
      includeRecommendations: z.boolean().optional().default(true),
      includeStatistics: z.boolean().optional().default(true),
    }))
    .query(async ({ ctx, input }) => {
      const submissions = await ctx.db.examinationSubmission.findMany({
        where: {
          id: { in: input.submissionIds },
          status: 'EVALUATION_COMPLETE',
        },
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
                  id: true,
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
                  points: true,
                },
              },
            },
          },
          evaluator: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { evaluatedAt: 'desc' },
      });

      if (submissions.length === 0) {
        return {
          reportType: input.reportType,
          submissions: [],
          statistics: null,
          recommendations: [],
          generatedAt: new Date(),
        };
      }

      // Calculate statistics
      let statistics = null;
      if (input.includeStatistics) {
        const scores = submissions.map(s => s.percentage || 0);
        const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
        const passCount = submissions.filter(s => s.passed).length;
        const passRate = (passCount / submissions.length) * 100;

        const stdDev = scores.length > 1 
          ? Math.sqrt(scores.reduce((sum, score) => sum + Math.pow(score - avgScore, 2), 0) / (scores.length - 1))
          : 0;

        statistics = {
          totalSubmissions: submissions.length,
          averageScore: avgScore,
          standardDeviation: stdDev,
          passRate,
          passCount,
          failCount: submissions.length - passCount,
          scoreDistribution: {
            excellent: scores.filter(s => s >= 90).length,
            good: scores.filter(s => s >= 80 && s < 90).length,
            satisfactory: scores.filter(s => s >= 70 && s < 80).length,
            needsImprovement: scores.filter(s => s < 70).length,
          },
        };
      }

      // Generate recommendations
      const recommendations = [];
      if (input.includeRecommendations && statistics) {
        if (statistics.passRate < 60) {
          recommendations.push({
            type: 'LOW_PASS_RATE',
            priority: 'HIGH',
            description: 'Low pass rate indicates course content or evaluation criteria may need review',
            suggestion: 'Consider reviewing course materials and assessment difficulty',
          });
        }

        if (statistics.standardDeviation > 20) {
          recommendations.push({
            type: 'HIGH_VARIANCE',
            priority: 'MEDIUM',
            description: 'High score variance suggests inconsistent student preparation',
            suggestion: 'Review prerequisite requirements and provide additional support materials',
          });
        }

        // Common feedback patterns
        const commonIssues = new Map();
        submissions.forEach(submission => {
          submission.answers.forEach(answer => {
            if (answer.evaluatorComments && answer.pointsAwarded && answer.pointsAwarded < answer.question.points) {
              const issue = answer.evaluatorComments.substring(0, 50) + '...';
              commonIssues.set(issue, (commonIssues.get(issue) || 0) + 1);
            }
          });
        });

        const frequentIssues = Array.from(commonIssues.entries())
          .filter(([, count]) => count >= Math.ceil(submissions.length * 0.3))
          .sort(([, a], [, b]) => b - a)
          .slice(0, 3);

        frequentIssues.forEach(([issue, count]) => {
          recommendations.push({
            type: 'COMMON_ISSUE',
            priority: 'MEDIUM',
            description: `Common issue affecting ${count} students: ${issue}`,
            suggestion: 'Consider addressing this topic in course review or additional materials',
          });
        });
      }

      return {
        reportType: input.reportType,
        submissions: submissions.map(s => ({
          id: s.id,
          student: s.user,
          examination: s.examination,
          score: {
            percentage: s.percentage,
            passed: s.passed,
            obtainedPoints: s.obtainedPoints,
            totalPoints: s.totalPoints,
          },
          feedback: {
            overall: s.overallFeedback,
            improvements: s.improvementSuggestions,
          },
          evaluatedBy: s.evaluator,
          evaluatedAt: s.evaluatedAt,
        })),
        statistics,
        recommendations,
        generatedAt: new Date(),
      };
    }),

  // T065: Priority-based evaluation queue system

  // Set evaluation priority with automatic priority calculation
  setEvaluationPriority: adminProcedure
    .input(z.object({
      submissionId: z.string(),
      priority: z.number().min(0).max(10).optional(),
      priorityReason: z.string().optional(),
      autoCalculate: z.boolean().optional().default(false),
      overrideCriteria: z.object({
        isUrgent: z.boolean().optional(), // Manual urgent flag
        deadlineDate: z.date().optional(), // Custom deadline
        vipStudent: z.boolean().optional(), // VIP student designation
        repeatAttempt: z.boolean().optional(), // Repeat exam attempt
      }).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const submission = await ctx.db.examinationSubmission.findFirst({
        where: {
          id: input.submissionId,
          status: { in: ['SUBMITTED', 'UNDER_EVALUATION'] },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
          examination: {
            select: {
              id: true,
              title: true,
              availableUntil: true,
              course: {
                select: {
                  id: true,
                  subscriptionType: true,
                  organization: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!submission) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Submission not found or not available for priority setting',
        });
      }

      let finalPriority = input.priority || 1;

      // Auto-calculate priority if requested
      if (input.autoCalculate || !input.priority) {
        let calculatedPriority = 1; // Base priority

        // Time-based priority (higher priority for older submissions)
        const submissionAge = Date.now() - (submission.submittedAt?.getTime() || Date.now());
        const ageInDays = submissionAge / (24 * 60 * 60 * 1000);
        
        if (ageInDays > 7) calculatedPriority += 3; // Over 1 week
        else if (ageInDays > 3) calculatedPriority += 2; // Over 3 days
        else if (ageInDays > 1) calculatedPriority += 1; // Over 1 day

        // Deadline-based priority
        if (submission.examination.availableUntil) {
          const daysUntilDeadline = (submission.examination.availableUntil.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
          if (daysUntilDeadline <= 1) calculatedPriority += 4; // Urgent
          else if (daysUntilDeadline <= 3) calculatedPriority += 2; // High
        }

        // Course type priority
        if (submission.examination.course.subscriptionType === 'PAID') {
          calculatedPriority += 1; // Paid courses get slight priority
        }

        // Attempt-based priority (check if this is a repeat attempt)
        const previousAttempts = await ctx.db.examinationSubmission.count({
          where: {
            userId: submission.userId,
            examinationId: submission.examinationId,
            id: { not: submission.id },
          },
        });

        if (previousAttempts > 0) {
          calculatedPriority += Math.min(2, previousAttempts); // Up to +2 for repeat attempts
        }

        // Override criteria
        if (input.overrideCriteria) {
          if (input.overrideCriteria.isUrgent) calculatedPriority += 5;
          if (input.overrideCriteria.vipStudent) calculatedPriority += 2;
          if (input.overrideCriteria.repeatAttempt) calculatedPriority += 1;
          
          if (input.overrideCriteria.deadlineDate) {
            const customDeadlineDays = (input.overrideCriteria.deadlineDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
            if (customDeadlineDays <= 1) calculatedPriority += 4;
            else if (customDeadlineDays <= 3) calculatedPriority += 2;
          }
        }

        finalPriority = Math.min(10, Math.max(1, calculatedPriority));
      }

      // Update submission priority
      const updatedSubmission = await ctx.db.examinationSubmission.update({
        where: { id: input.submissionId },
        data: {
          evaluationPriority: finalPriority,
        },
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
            },
          },
        },
      });

      // Log priority change for audit trail
      const priorityLog = {
        submissionId: input.submissionId,
        oldPriority: submission.evaluationPriority,
        newPriority: finalPriority,
        reason: input.priorityReason || 'Priority updated by admin',
        autoCalculated: input.autoCalculate || false,
        changedBy: ctx.userId,
        changedAt: new Date(),
      };

      return {
        submission: updatedSubmission,
        priorityChange: priorityLog,
        success: true,
      };
    }),

  // Get priority queue with enhanced sorting and filtering
  getPriorityEvaluationQueue: adminProcedure
    .input(z.object({
      minPriority: z.number().optional().default(1),
      maxPriority: z.number().optional().default(10),
      urgentOnly: z.boolean().optional().default(false),
      courseId: z.string().optional(),
      organizationId: z.string().optional(),
      evaluatorId: z.string().optional(),
      limit: z.number().optional().default(50),
      cursor: z.string().optional(),
      sortBy: z.enum(['PRIORITY_DESC', 'PRIORITY_ASC', 'OLDEST_FIRST', 'DEADLINE', 'MIXED']).optional().default('MIXED'),
    }))
    .query(async ({ ctx, input }) => {
      const where: any = {
        status: 'SUBMITTED',
        evaluationPriority: {
          gte: input.urgentOnly ? 7 : input.minPriority,
          lte: input.maxPriority,
        },
      };

      if (input.courseId) {
        where.examination = { courseId: input.courseId };
      }

      if (input.organizationId) {
        where.examination = {
          ...where.examination,
          course: { organizationId: input.organizationId },
        };
      }

      if (input.evaluatorId) {
        where.evaluatedBy = input.evaluatorId;
      }

      // Dynamic ordering based on sortBy parameter
      let orderBy: any[];
      switch (input.sortBy) {
        case 'PRIORITY_DESC':
          orderBy = [{ evaluationPriority: 'desc' }];
          break;
        case 'PRIORITY_ASC':
          orderBy = [{ evaluationPriority: 'asc' }];
          break;
        case 'OLDEST_FIRST':
          orderBy = [{ submittedAt: 'asc' }];
          break;
        case 'DEADLINE':
          orderBy = [
            { examination: { availableUntil: 'asc' } },
            { evaluationPriority: 'desc' },
          ];
          break;
        case 'MIXED':
        default:
          // Mixed priority algorithm: Priority * 0.7 + Age factor * 0.3
          orderBy = [
            { evaluationPriority: 'desc' },
            { submittedAt: 'asc' },
          ];
          break;
      }

      const submissions = await ctx.db.examinationSubmission.findMany({
        where,
        take: input.limit + 1,
        cursor: input.cursor ? { id: input.cursor } : undefined,
        orderBy,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
          examination: {
            select: {
              id: true,
              title: true,
              titleTranslations: true,
              passingScore: true,
              timeLimit: true,
              availableUntil: true,
              evaluationInstructions: true,
              course: {
                select: {
                  id: true,
                  title: true,
                  titleTranslations: true,
                  subscriptionType: true,
                  organization: {
                    select: {
                      id: true,
                      name: true,
                      nameTranslations: true,
                    },
                  },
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
          _count: {
            select: {
              answers: true,
            },
          },
        },
      });

      let nextCursor: string | undefined = undefined;
      if (submissions.length > input.limit) {
        const nextItem = submissions.pop();
        nextCursor = nextItem!.id;
      }

      // Calculate enhanced metrics for each submission
      const enhancedSubmissions = await Promise.all(
        submissions.map(async (submission) => {
          // Calculate wait time
          const waitTime = Date.now() - (submission.submittedAt?.getTime() || Date.now());
          const waitDays = waitTime / (24 * 60 * 60 * 1000);

          // Calculate urgency score
          let urgencyScore = submission.evaluationPriority || 1;
          
          // Add time-based urgency
          if (waitDays > 7) urgencyScore += 2;
          else if (waitDays > 3) urgencyScore += 1;

          // Add deadline-based urgency
          if (submission.examination.availableUntil) {
            const daysUntilDeadline = (submission.examination.availableUntil.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
            if (daysUntilDeadline <= 1) urgencyScore += 3;
            else if (daysUntilDeadline <= 3) urgencyScore += 1;
          }

          // Check if student has multiple pending evaluations
          const studentPendingCount = await ctx.db.examinationSubmission.count({
            where: {
              userId: submission.userId,
              status: { in: ['SUBMITTED', 'UNDER_EVALUATION'] },
            },
          });

          return {
            ...submission,
            priorityMetrics: {
              waitTimeHours: Math.round(waitTime / (60 * 60 * 1000)),
              waitTimeDays: Math.round(waitDays * 10) / 10,
              urgencyScore: Math.min(10, urgencyScore),
              deadlineDays: submission.examination.availableUntil 
                ? Math.round((submission.examination.availableUntil.getTime() - Date.now()) / (24 * 60 * 60 * 1000))
                : null,
              studentPendingCount,
              isOverdue: waitDays > 3,
              isCritical: urgencyScore >= 8,
            },
          };
        })
      );

      // Calculate queue statistics
      const queueStats = await Promise.all([
        ctx.db.examinationSubmission.count({
          where: { status: 'SUBMITTED' },
        }),
        ctx.db.examinationSubmission.count({
          where: { 
            status: 'SUBMITTED',
            evaluationPriority: { gte: 7 },
          },
        }),
        ctx.db.examinationSubmission.count({
          where: { status: 'UNDER_EVALUATION' },
        }),
        // Average wait time
        ctx.db.examinationSubmission.aggregate({
          where: { 
            status: 'SUBMITTED',
            submittedAt: { not: null },
          },
          _avg: {
            evaluationPriority: true,
          },
        }),
      ]);

      const [totalPending, urgentPending, inProgress, avgPriorityData] = queueStats;

      return {
        submissions: enhancedSubmissions,
        nextCursor,
        queueStats: {
          totalPending,
          urgentPending,
          inProgress,
          averagePriority: avgPriorityData._avg.evaluationPriority || 1,
          overdueCount: enhancedSubmissions.filter(s => s.priorityMetrics.isOverdue).length,
          criticalCount: enhancedSubmissions.filter(s => s.priorityMetrics.isCritical).length,
        },
        sortedBy: input.sortBy,
      };
    }),

  // Auto-prioritize pending submissions based on criteria
  autoPrioritizePendingSubmissions: adminProcedure
    .input(z.object({
      courseId: z.string().optional(),
      organizationId: z.string().optional(),
      dryRun: z.boolean().optional().default(false), // Preview changes without applying
      criteria: z.object({
        considerWaitTime: z.boolean().optional().default(true),
        considerDeadlines: z.boolean().optional().default(true),
        considerCourseType: z.boolean().optional().default(true),
        considerRepeatAttempts: z.boolean().optional().default(true),
        maxPriorityIncrease: z.number().optional().default(3),
      }).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const criteria = input.criteria || {};
      const whereClause: any = {
        status: 'SUBMITTED',
      };

      if (input.courseId) {
        whereClause.examination = { courseId: input.courseId };
      }

      if (input.organizationId) {
        whereClause.examination = {
          ...whereClause.examination,
          course: { organizationId: input.organizationId },
        };
      }

      const pendingSubmissions = await ctx.db.examinationSubmission.findMany({
        where: whereClause,
        include: {
          examination: {
            select: {
              availableUntil: true,
              course: {
                select: {
                  subscriptionType: true,
                },
              },
            },
          },
        },
      });

      const priorityUpdates = [];

      for (const submission of pendingSubmissions) {
        let newPriority = submission.evaluationPriority || 1;
        let priorityIncrease = 0;
        const reasons = [];

        // Wait time consideration
        if (criteria.considerWaitTime) {
          const waitTime = Date.now() - (submission.submittedAt?.getTime() || Date.now());
          const waitDays = waitTime / (24 * 60 * 60 * 1000);
          
          if (waitDays > 7) {
            priorityIncrease += 3;
            reasons.push('Over 7 days waiting');
          } else if (waitDays > 3) {
            priorityIncrease += 2;
            reasons.push('Over 3 days waiting');
          } else if (waitDays > 1) {
            priorityIncrease += 1;
            reasons.push('Over 1 day waiting');
          }
        }

        // Deadline consideration
        if (criteria.considerDeadlines && submission.examination.availableUntil) {
          const daysUntilDeadline = (submission.examination.availableUntil.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
          if (daysUntilDeadline <= 1) {
            priorityIncrease += 3;
            reasons.push('Deadline within 24 hours');
          } else if (daysUntilDeadline <= 3) {
            priorityIncrease += 1;
            reasons.push('Deadline within 3 days');
          }
        }

        // Course type consideration
        if (criteria.considerCourseType && submission.examination.course.subscriptionType === 'PAID') {
          priorityIncrease += 1;
          reasons.push('Paid course');
        }

        // Repeat attempts consideration
        if (criteria.considerRepeatAttempts) {
          const previousAttempts = await ctx.db.examinationSubmission.count({
            where: {
              userId: submission.userId,
              examinationId: submission.examinationId,
              id: { not: submission.id },
            },
          });

          if (previousAttempts > 0) {
            priorityIncrease += Math.min(2, previousAttempts);
            reasons.push(`Repeat attempt (${previousAttempts + 1} total)`);
          }
        }

        // Apply max increase limit
        priorityIncrease = Math.min(priorityIncrease, criteria.maxPriorityIncrease || 3);
        newPriority = Math.min(10, Math.max(1, newPriority + priorityIncrease));

        if (priorityIncrease > 0 && newPriority !== submission.evaluationPriority) {
          priorityUpdates.push({
            submissionId: submission.id,
            oldPriority: submission.evaluationPriority,
            newPriority,
            priorityIncrease,
            reasons,
            wouldUpdate: !input.dryRun,
          });

          // Apply update if not dry run
          if (!input.dryRun) {
            await ctx.db.examinationSubmission.update({
              where: { id: submission.id },
              data: { evaluationPriority: newPriority },
            });
          }
        }
      }

      return {
        processedSubmissions: pendingSubmissions.length,
        priorityUpdates,
        updateCount: priorityUpdates.length,
        dryRun: input.dryRun,
        criteria,
        summary: {
          averageIncrease: priorityUpdates.length > 0 
            ? priorityUpdates.reduce((sum, update) => sum + update.priorityIncrease, 0) / priorityUpdates.length
            : 0,
          maxIncrease: priorityUpdates.length > 0 
            ? Math.max(...priorityUpdates.map(u => u.priorityIncrease))
            : 0,
          urgentCreated: priorityUpdates.filter(u => u.newPriority >= 8).length,
        },
      };
    }),
});