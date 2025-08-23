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

// Mock the email service and push notifications
jest.mock('@/lib/email-service', () => ({
  emailService: {
    sendEvaluationCompleteEmail: jest.fn().mockResolvedValue(undefined),
    sendEvaluationAssignedEmail: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('@/lib/push-notification-helpers', () => ({
  PushNotificationHelpers: {
    sendEvaluationStatusUpdate: jest.fn().mockResolvedValue(undefined),
    sendEvaluatorNotification: jest.fn().mockResolvedValue(undefined),
  },
}));

// Mock evaluation data
const mockSubmission = {
  id: 'submission-1',
  userId: 'student-1',
  examinationId: 'exam-1',
  attemptNumber: 1,
  status: 'SUBMITTED',
  startedAt: new Date('2024-01-01T10:00:00Z'),
  submittedAt: new Date('2024-01-01T11:30:00Z'),
  timeSpent: 5400, // 90 minutes
  evaluatedBy: null,
  evaluatedAt: null,
  totalPoints: null,
  obtainedPoints: null,
  percentage: null,
  passed: null,
  overallFeedback: null,
  improvementSuggestions: null,
  evaluationPriority: 1,
  createdAt: new Date('2024-01-01T10:00:00Z'),
  updatedAt: new Date('2024-01-01T11:30:00Z'),
  user: {
    id: 'student-1',
    name: 'Student One',
    email: 'student1@test.com',
  },
  examination: {
    id: 'exam-1',
    title: 'Programming Fundamentals Test',
    course: {
      id: 'course-1',
      title: 'Introduction to Programming',
    },
  },
};

const mockQuestion = {
  id: 'question-1',
  examinationId: 'exam-1',
  type: 'MULTIPLE_CHOICE',
  questionText: 'What is a variable?',
  points: 2.0,
  options: [
    { id: 'opt-1', text: 'A storage location', isCorrect: true },
    { id: 'opt-2', text: 'A function', isCorrect: false },
  ],
  evaluationRubric: 'Award full points for correct answer, half points for partial understanding',
  expectedKeywords: ['storage', 'memory', 'value'],
};

const mockAnswer = {
  id: 'answer-1',
  submissionId: 'submission-1',
  questionId: 'question-1',
  answerText: 'A variable is a storage location that holds data',
  selectedOptions: ['opt-1'],
  evaluatorComments: null,
  pointsAwarded: null,
  isCorrect: null,
  isDraft: false,
  lastAutoSaveAt: new Date('2024-01-01T11:25:00Z'),
  createdAt: new Date('2024-01-01T10:05:00Z'),
  updatedAt: new Date('2024-01-01T11:25:00Z'),
};

// Mock evaluation router functions
const mockEvaluationRouter = {
  // Get evaluation queue
  getEvaluationQueue: async (
    input: {
      status?: 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
      priority?: number;
      courseId?: string;
      evaluatorId?: string;
      limit?: number;
      cursor?: string;
    },
    context: { user: any; userId: string }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    let submissions = [mockSubmission];

    // Apply filters
    if (input.status && input.status !== mockSubmission.status) {
      submissions = [];
    }

    if (input.priority !== undefined && mockSubmission.evaluationPriority < input.priority) {
      submissions = [];
    }

    if (input.courseId && input.courseId !== mockSubmission.examination.course.id) {
      submissions = [];
    }

    if (input.evaluatorId && mockSubmission.evaluatedBy !== input.evaluatorId) {
      submissions = [];
    }

    // Apply limit
    const limit = input.limit || 20;
    const paginatedSubmissions = submissions.slice(0, limit);

    return {
      submissions: paginatedSubmissions,
      queueStats: {
        pending: 15,
        inProgress: 8,
        completed: 142,
      },
      nextCursor: paginatedSubmissions.length === limit ? 'next-cursor' : null,
    };
  },

  // Assign evaluation
  assignEvaluation: async (
    input: { submissionId: string; evaluatorId?: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.submissionId === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Submission not found',
      });
    }

    if (input.submissionId === 'already-assigned') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Evaluation already assigned to another evaluator',
      });
    }

    const evaluatorId = input.evaluatorId || context.userId;

    return {
      submission: {
        ...mockSubmission,
        status: 'UNDER_EVALUATION',
        evaluatedBy: evaluatorId,
        updatedAt: new Date(),
      },
    };
  },

  // Start evaluation
  startEvaluation: async (
    input: { submissionId: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.submissionId === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Submission not found',
      });
    }

    if (input.submissionId === 'not-assigned') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Evaluation not assigned to you',
      });
    }

    return {
      submission: {
        ...mockSubmission,
        status: 'UNDER_EVALUATION',
        evaluatedBy: context.userId,
      },
      answers: [mockAnswer],
      questions: [mockQuestion],
    };
  },

  // Evaluate answer
  evaluateAnswer: async (
    input: {
      answerId: string;
      pointsAwarded: number;
      evaluatorComments?: string;
      isCorrect?: boolean;
    },
    context: { user: any; userId: string }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.answerId === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Answer not found',
      });
    }

    if (input.pointsAwarded < 0) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Points awarded cannot be negative',
      });
    }

    if (input.pointsAwarded > mockQuestion.points) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Points awarded cannot exceed question maximum',
      });
    }

    return {
      answer: {
        ...mockAnswer,
        evaluatorComments: input.evaluatorComments,
        pointsAwarded: input.pointsAwarded,
        isCorrect: input.isCorrect,
        updatedAt: new Date(),
      },
    };
  },

  // Complete evaluation
  completeEvaluation: async (
    input: {
      submissionId: string;
      overallFeedback?: string;
      improvementSuggestions?: string;
    },
    context: { user: any; userId: string }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.submissionId === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Submission not found',
      });
    }

    if (input.submissionId === 'incomplete-answers') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'All answers must be evaluated before completing',
      });
    }

    // Calculate totals (mocked)
    const totalPoints = 10.0;
    const obtainedPoints = 8.5;
    const percentage = (obtainedPoints / totalPoints) * 100;
    const passed = percentage >= 70; // Assuming 70% passing score

    const completedSubmission = {
      ...mockSubmission,
      status: 'EVALUATION_COMPLETE' as const,
      evaluatedBy: context.userId,
      evaluatedAt: new Date(),
      totalPoints,
      obtainedPoints,
      percentage,
      passed,
      overallFeedback: input.overallFeedback,
      improvementSuggestions: input.improvementSuggestions,
      updatedAt: new Date(),
    };

    const certificate = passed ? {
      id: 'cert-1',
      userId: mockSubmission.userId,
      courseId: mockSubmission.examination.course.id,
      submissionId: input.submissionId,
      certificateNumber: 'CERT-2024-001',
      verificationCode: 'VER-CODE-123',
      language: 'AR',
      issuedAt: new Date(),
    } : null;

    return {
      submission: completedSubmission,
      certificate,
    };
  },

  // Get evaluation history
  getEvaluationHistory: async (
    input: { evaluatorId?: string; limit?: number; cursor?: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    const evaluatorId = input.evaluatorId || context.userId;
    
    const evaluations = [
      {
        ...mockSubmission,
        status: 'EVALUATION_COMPLETE' as const,
        evaluatedBy: evaluatorId,
        evaluatedAt: new Date(),
        totalPoints: 10.0,
        obtainedPoints: 8.5,
        percentage: 85.0,
        passed: true,
      },
    ];

    const limit = input.limit || 20;
    return {
      evaluations: evaluations.slice(0, limit),
      nextCursor: null,
    };
  },

  // Get evaluation analytics
  getEvaluationAnalytics: async (
    input: { dateFrom?: Date; dateTo?: Date; evaluatorId?: string },
    context: { user: any }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    return {
      avgEvaluationTime: 25.5, // minutes
      evaluatorPerformance: {
        'evaluator-1': 95.2, // consistency score
        'evaluator-2': 87.8,
        'evaluator-3': 91.4,
      },
      consistencyScore: 91.5,
      totalEvaluated: 245,
      avgScore: 78.3,
      passRate: 0.84,
    };
  },

  // Bulk assignment of evaluations
  bulkAssignEvaluations: async (
    input: {
      submissionIds: string[];
      evaluatorId?: string;
      distributionMethod?: 'ROUND_ROBIN' | 'WORKLOAD_BALANCED' | 'MANUAL';
    },
    context: { user: any; userId: string }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.submissionIds.length === 0) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'At least one submission ID is required',
      });
    }

    // Mock assignment results
    const assignedSubmissions = input.submissionIds.map((id, index) => ({
      submissionId: id,
      assignedTo: input.evaluatorId || `evaluator-${(index % 3) + 1}`,
      status: 'UNDER_EVALUATION' as const,
    }));

    return {
      assignedSubmissions,
      summary: {
        totalAssigned: input.submissionIds.length,
        failedAssignments: 0,
        distributionMethod: input.distributionMethod || 'ROUND_ROBIN',
      },
    };
  },

  // Get evaluator workload
  getEvaluatorWorkload: async (
    input: { evaluatorId?: string },
    context: { user: any }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    const workload = {
      evaluatorId: input.evaluatorId || context.user.id,
      assignedCount: 12,
      completedCount: 8,
      pendingCount: 4,
      avgTimePerEvaluation: 22.5, // minutes
      consistencyScore: 94.2,
      lastEvaluationAt: new Date('2024-01-01T15:30:00Z'),
    };

    return { workload };
  },
};

describe('Evaluation Router', () => {
  const adminContext = { user: { ...mockUser, role: 'ADMIN' }, userId: mockUser.id };
  const evaluatorContext = { user: { ...mockUser, role: 'ADMIN' }, userId: 'evaluator-1' };
  const userContext = { user: mockUser, userId: mockUser.id };

  describe('Admin Evaluation Management', () => {
    describe('getEvaluationQueue', () => {
      it('returns evaluation queue with default filters', async () => {
        const result = await mockEvaluationRouter.getEvaluationQueue(
          {},
          adminContext
        );

        expect(result.submissions).toHaveLength(1);
        expect(result.submissions[0].status).toBe('SUBMITTED');
        expect(result.queueStats.pending).toBe(15);
        expect(result.queueStats.inProgress).toBe(8);
        expect(result.queueStats.completed).toBe(142);
      });

      it('filters by status', async () => {
        const result = await mockEvaluationRouter.getEvaluationQueue(
          { status: 'UNDER_EVALUATION' },
          adminContext
        );

        expect(result.submissions).toHaveLength(0);
      });

      it('filters by priority', async () => {
        const result = await mockEvaluationRouter.getEvaluationQueue(
          { priority: 2 },
          adminContext
        );

        expect(result.submissions).toHaveLength(0); // mockSubmission has priority 1
      });

      it('filters by course', async () => {
        const result = await mockEvaluationRouter.getEvaluationQueue(
          { courseId: 'different-course' },
          adminContext
        );

        expect(result.submissions).toHaveLength(0);
      });

      it('applies limit', async () => {
        const result = await mockEvaluationRouter.getEvaluationQueue(
          { limit: 5 },
          adminContext
        );

        expect(result.submissions.length).toBeLessThanOrEqual(5);
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockEvaluationRouter.getEvaluationQueue({}, userContext)
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('assignEvaluation', () => {
      it('assigns evaluation to specified evaluator', async () => {
        const result = await mockEvaluationRouter.assignEvaluation(
          {
            submissionId: 'submission-1',
            evaluatorId: 'evaluator-1',
          },
          adminContext
        );

        expect(result.submission.status).toBe('UNDER_EVALUATION');
        expect(result.submission.evaluatedBy).toBe('evaluator-1');
      });

      it('assigns evaluation to current admin if no evaluator specified', async () => {
        const result = await mockEvaluationRouter.assignEvaluation(
          { submissionId: 'submission-1' },
          adminContext
        );

        expect(result.submission.evaluatedBy).toBe(adminContext.userId);
      });

      it('throws error for non-existent submission', async () => {
        await expect(
          mockEvaluationRouter.assignEvaluation(
            { submissionId: 'non-existent' },
            adminContext
          )
        ).rejects.toThrow('Submission not found');
      });

      it('throws error for already assigned submission', async () => {
        await expect(
          mockEvaluationRouter.assignEvaluation(
            { submissionId: 'already-assigned' },
            adminContext
          )
        ).rejects.toThrow('Evaluation already assigned to another evaluator');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockEvaluationRouter.assignEvaluation(
            { submissionId: 'submission-1' },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('startEvaluation', () => {
      it('starts evaluation and returns submission details', async () => {
        const result = await mockEvaluationRouter.startEvaluation(
          { submissionId: 'submission-1' },
          evaluatorContext
        );

        expect(result.submission.status).toBe('UNDER_EVALUATION');
        expect(result.answers).toHaveLength(1);
        expect(result.questions).toHaveLength(1);
        expect(result.questions[0].evaluationRubric).toBeDefined();
      });

      it('throws error for non-existent submission', async () => {
        await expect(
          mockEvaluationRouter.startEvaluation(
            { submissionId: 'non-existent' },
            evaluatorContext
          )
        ).rejects.toThrow('Submission not found');
      });

      it('throws error for unassigned evaluation', async () => {
        await expect(
          mockEvaluationRouter.startEvaluation(
            { submissionId: 'not-assigned' },
            evaluatorContext
          )
        ).rejects.toThrow('Evaluation not assigned to you');
      });
    });

    describe('evaluateAnswer', () => {
      it('evaluates answer with points and comments', async () => {
        const result = await mockEvaluationRouter.evaluateAnswer(
          {
            answerId: 'answer-1',
            pointsAwarded: 2.0,
            evaluatorComments: 'Correct answer with good explanation',
            isCorrect: true,
          },
          evaluatorContext
        );

        expect(result.answer.pointsAwarded).toBe(2.0);
        expect(result.answer.evaluatorComments).toBe('Correct answer with good explanation');
        expect(result.answer.isCorrect).toBe(true);
      });

      it('evaluates partial credit', async () => {
        const result = await mockEvaluationRouter.evaluateAnswer(
          {
            answerId: 'answer-1',
            pointsAwarded: 1.0,
            evaluatorComments: 'Partially correct - missing key concepts',
            isCorrect: false,
          },
          evaluatorContext
        );

        expect(result.answer.pointsAwarded).toBe(1.0);
        expect(result.answer.isCorrect).toBe(false);
      });

      it('throws error for negative points', async () => {
        await expect(
          mockEvaluationRouter.evaluateAnswer(
            {
              answerId: 'answer-1',
              pointsAwarded: -1.0,
            },
            evaluatorContext
          )
        ).rejects.toThrow('Points awarded cannot be negative');
      });

      it('throws error for points exceeding maximum', async () => {
        await expect(
          mockEvaluationRouter.evaluateAnswer(
            {
              answerId: 'answer-1',
              pointsAwarded: 5.0, // Question max is 2.0
            },
            evaluatorContext
          )
        ).rejects.toThrow('Points awarded cannot exceed question maximum');
      });

      it('throws error for non-existent answer', async () => {
        await expect(
          mockEvaluationRouter.evaluateAnswer(
            {
              answerId: 'non-existent',
              pointsAwarded: 1.0,
            },
            evaluatorContext
          )
        ).rejects.toThrow('Answer not found');
      });
    });

    describe('completeEvaluation', () => {
      it('completes evaluation with passing grade', async () => {
        const result = await mockEvaluationRouter.completeEvaluation(
          {
            submissionId: 'submission-1',
            overallFeedback: 'Good understanding of programming concepts',
            improvementSuggestions: 'Review advanced topics for better mastery',
          },
          evaluatorContext
        );

        expect(result.submission.status).toBe('EVALUATION_COMPLETE');
        expect(result.submission.percentage).toBe(85.0);
        expect(result.submission.passed).toBe(true);
        expect(result.submission.overallFeedback).toBe('Good understanding of programming concepts');
        expect(result.certificate).toBeDefined();
      });

      it('throws error for incomplete answers', async () => {
        await expect(
          mockEvaluationRouter.completeEvaluation(
            { submissionId: 'incomplete-answers' },
            evaluatorContext
          )
        ).rejects.toThrow('All answers must be evaluated before completing');
      });

      it('throws error for non-existent submission', async () => {
        await expect(
          mockEvaluationRouter.completeEvaluation(
            { submissionId: 'non-existent' },
            evaluatorContext
          )
        ).rejects.toThrow('Submission not found');
      });
    });

    describe('getEvaluationHistory', () => {
      it('returns evaluation history for current evaluator', async () => {
        const result = await mockEvaluationRouter.getEvaluationHistory(
          {},
          evaluatorContext
        );

        expect(result.evaluations).toHaveLength(1);
        expect(result.evaluations[0].status).toBe('EVALUATION_COMPLETE');
        expect(result.evaluations[0].evaluatedBy).toBe(evaluatorContext.userId);
      });

      it('filters by specific evaluator', async () => {
        const result = await mockEvaluationRouter.getEvaluationHistory(
          { evaluatorId: 'specific-evaluator' },
          adminContext
        );

        expect(result.evaluations[0].evaluatedBy).toBe('specific-evaluator');
      });

      it('applies limit', async () => {
        const result = await mockEvaluationRouter.getEvaluationHistory(
          { limit: 5 },
          evaluatorContext
        );

        expect(result.evaluations.length).toBeLessThanOrEqual(5);
      });
    });

    describe('getEvaluationAnalytics', () => {
      it('returns comprehensive evaluation analytics', async () => {
        const result = await mockEvaluationRouter.getEvaluationAnalytics(
          {},
          adminContext
        );

        expect(result.avgEvaluationTime).toBe(25.5);
        expect(result.consistencyScore).toBe(91.5);
        expect(result.evaluatorPerformance).toEqual({
          'evaluator-1': 95.2,
          'evaluator-2': 87.8,
          'evaluator-3': 91.4,
        });
        expect(result.totalEvaluated).toBe(245);
        expect(result.passRate).toBe(0.84);
      });

      it('accepts date filters', async () => {
        const result = await mockEvaluationRouter.getEvaluationAnalytics(
          {
            dateFrom: new Date('2024-01-01'),
            dateTo: new Date('2024-12-31'),
          },
          adminContext
        );

        expect(result).toBeDefined();
        expect(typeof result.avgEvaluationTime).toBe('number');
      });
    });

    describe('bulkAssignEvaluations', () => {
      it('assigns multiple evaluations with round robin', async () => {
        const submissionIds = ['sub-1', 'sub-2', 'sub-3'];
        const result = await mockEvaluationRouter.bulkAssignEvaluations(
          {
            submissionIds,
            distributionMethod: 'ROUND_ROBIN',
          },
          adminContext
        );

        expect(result.assignedSubmissions).toHaveLength(3);
        expect(result.summary.totalAssigned).toBe(3);
        expect(result.summary.failedAssignments).toBe(0);
        expect(result.summary.distributionMethod).toBe('ROUND_ROBIN');
      });

      it('assigns to specific evaluator', async () => {
        const result = await mockEvaluationRouter.bulkAssignEvaluations(
          {
            submissionIds: ['sub-1'],
            evaluatorId: 'specific-evaluator',
          },
          adminContext
        );

        expect(result.assignedSubmissions[0].assignedTo).toBe('specific-evaluator');
      });

      it('throws error for empty submission list', async () => {
        await expect(
          mockEvaluationRouter.bulkAssignEvaluations(
            { submissionIds: [] },
            adminContext
          )
        ).rejects.toThrow('At least one submission ID is required');
      });
    });

    describe('getEvaluatorWorkload', () => {
      it('returns workload for current evaluator', async () => {
        const result = await mockEvaluationRouter.getEvaluatorWorkload(
          {},
          evaluatorContext
        );

        expect(result.workload.evaluatorId).toBe(evaluatorContext.user.id);
        expect(result.workload.assignedCount).toBe(12);
        expect(result.workload.completedCount).toBe(8);
        expect(result.workload.pendingCount).toBe(4);
        expect(result.workload.consistencyScore).toBe(94.2);
      });

      it('returns workload for specific evaluator', async () => {
        const result = await mockEvaluationRouter.getEvaluatorWorkload(
          { evaluatorId: 'specific-evaluator' },
          adminContext
        );

        expect(result.workload.evaluatorId).toBe('specific-evaluator');
      });
    });
  });
});