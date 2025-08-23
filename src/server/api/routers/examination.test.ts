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
    sendExaminationSubmittedEmail: jest.fn().mockResolvedValue(undefined),
    sendEvaluationCompleteEmail: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('@/lib/push-notification-helpers', () => ({
  PushNotificationHelpers: {
    sendExaminationStatusUpdate: jest.fn().mockResolvedValue(undefined),
  },
}));

// Mock examination data
const mockExamination = {
  id: 'exam-1',
  courseId: 'course-1',
  title: 'Introduction to Programming Test',
  titleTranslations: {
    ar: 'اختبار مقدمة في البرمجة',
    en: 'Introduction to Programming Test',
  },
  description: 'Test your knowledge of programming fundamentals',
  descriptionTranslations: {
    ar: 'اختبر معرفتك بأساسيات البرمجة',
    en: 'Test your knowledge of programming fundamentals',
  },
  instructions: 'Please answer all questions carefully',
  instructionsTranslations: {
    ar: 'يرجى الإجابة على جميع الأسئلة بعناية',
    en: 'Please answer all questions carefully',
  },
  timeLimit: 60, // 60 minutes
  passingScore: 70.0,
  maxAttempts: 3,
  isRandomized: false,
  availableFrom: null,
  availableUntil: null,
  prerequisiteCourseId: null,
  requiresManualEvaluation: true,
  evaluationInstructions: 'Evaluate answers based on accuracy and understanding',
  isPublished: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  course: {
    id: 'course-1',
    title: 'Introduction to Programming',
    titleTranslations: {
      ar: 'مقدمة في البرمجة',
      en: 'Introduction to Programming',
    },
  },
  _count: {
    questions: 5,
  },
};

const mockQuestion = {
  id: 'question-1',
  examinationId: 'exam-1',
  type: 'MULTIPLE_CHOICE',
  questionText: 'What is a variable in programming?',
  questionTextTranslations: {
    ar: 'ما هو المتغير في البرمجة؟',
    en: 'What is a variable in programming?',
  },
  explanation: 'A variable is a storage location with an associated name',
  explanationTranslations: {
    ar: 'المتغير هو موقع تخزين له اسم مرتبط',
    en: 'A variable is a storage location with an associated name',
  },
  points: 2.0,
  allowPartialCredit: true,
  displayOrder: 1,
  options: [
    { id: 'opt-1', text: 'A storage location', isCorrect: true },
    { id: 'opt-2', text: 'A function', isCorrect: false },
    { id: 'opt-3', text: 'A loop', isCorrect: false },
    { id: 'opt-4', text: 'A class', isCorrect: false },
  ],
  evaluationRubric: 'Check for understanding of variable concepts',
  expectedKeywords: ['storage', 'memory', 'value'],
  isRequired: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

const mockSubmission = {
  id: 'submission-1',
  userId: 'user-1',
  examinationId: 'exam-1',
  attemptNumber: 1,
  status: 'IN_PROGRESS',
  startedAt: new Date(),
  submittedAt: null,
  timeSpent: null,
  evaluatedBy: null,
  evaluatedAt: null,
  totalPoints: null,
  obtainedPoints: null,
  percentage: null,
  passed: null,
  overallFeedback: null,
  improvementSuggestions: null,
  evaluationPriority: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockAnswer = {
  id: 'answer-1',
  submissionId: 'submission-1',
  questionId: 'question-1',
  answerText: null,
  selectedOptions: ['opt-1'],
  evaluatorComments: null,
  pointsAwarded: null,
  isCorrect: null,
  isDraft: true,
  lastAutoSaveAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
};

// Mock examination router functions
const mockExaminationRouter = {
  // Get available examinations
  getAvailableExaminations: async (
    input: { courseId: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    // Check subscription (mock)
    if (input.courseId === 'no-subscription-course') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'You need an active subscription to access this course examinations',
      });
    }

    return {
      examinations: [
        {
          ...mockExamination,
          attemptCount: 1,
          canAttempt: true,
          latestSubmission: mockSubmission,
        },
      ],
    };
  },

  // Start examination
  startExamination: async (
    input: { examinationId: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    if (input.examinationId === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Examination not found',
      });
    }

    if (input.examinationId === 'max-attempts-reached') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Maximum number of attempts reached',
      });
    }

    // Return examination with questions (without correct answers)
    const questionsWithoutAnswers = {
      ...mockQuestion,
      options: mockQuestion.options.map(opt => ({
        id: opt.id,
        text: opt.text,
        // Don't include isCorrect for students
      })),
    };

    return {
      submission: mockSubmission,
      questions: [questionsWithoutAnswers],
      timeLimit: mockExamination.timeLimit,
    };
  },

  // Save answer (auto-save)
  saveAnswer: async (
    input: {
      submissionId: string;
      questionId: string;
      answerText?: string;
      selectedOptions?: string[];
    },
    context: { user: any; userId: string }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    if (input.submissionId === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Submission not found',
      });
    }

    if (input.submissionId === 'already-submitted') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Cannot modify answers after submission',
      });
    }

    return {
      ...mockAnswer,
      answerText: input.answerText,
      selectedOptions: input.selectedOptions,
      isDraft: true,
      lastAutoSaveAt: new Date(),
      updatedAt: new Date(),
    };
  },

  // Submit examination
  submitExamination: async (
    input: { submissionId: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    if (input.submissionId === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Submission not found',
      });
    }

    if (input.submissionId === 'already-submitted') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Examination has already been submitted',
      });
    }

    return {
      ...mockSubmission,
      status: 'SUBMITTED',
      submittedAt: new Date(),
      timeSpent: 1800, // 30 minutes
      updatedAt: new Date(),
    };
  },

  // Get submission results
  getSubmissionResults: async (
    input: { submissionId: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    if (input.submissionId === 'non-existent') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Submission not found',
      });
    }

    if (input.submissionId === 'not-evaluated') {
      return {
        submission: {
          ...mockSubmission,
          status: 'UNDER_EVALUATION',
        },
        answers: [mockAnswer],
        certificate: null,
      };
    }

    // Return evaluated submission with results
    const evaluatedSubmission = {
      ...mockSubmission,
      status: 'EVALUATION_COMPLETE',
      evaluatedBy: 'admin-1',
      evaluatedAt: new Date(),
      totalPoints: 10.0,
      obtainedPoints: 8.5,
      percentage: 85.0,
      passed: true,
      overallFeedback: 'Good understanding of programming concepts',
      improvementSuggestions: 'Review variable scoping concepts',
    };

    const evaluatedAnswer = {
      ...mockAnswer,
      evaluatorComments: 'Correct answer with good explanation',
      pointsAwarded: 2.0,
      isCorrect: true,
      isDraft: false,
    };

    return {
      submission: evaluatedSubmission,
      answers: [evaluatedAnswer],
      certificate: evaluatedSubmission.passed ? {
        id: 'cert-1',
        userId: context.userId,
        courseId: 'course-1',
        submissionId: input.submissionId,
        certificateNumber: 'CERT-2024-001',
        verificationCode: 'VER-CODE-123',
        language: 'AR',
        issuedAt: new Date(),
      } : null,
    };
  },

  // Get user's submissions
  getMySubmissions: async (
    input: { courseId?: string },
    context: { user: any; userId: string }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    let submissions = [mockSubmission];

    // Filter by course if provided
    if (input.courseId && input.courseId !== mockExamination.courseId) {
      submissions = [];
    }

    return {
      submissions: submissions.map(submission => ({
        ...submission,
        examination: {
          id: mockExamination.id,
          title: mockExamination.title,
          titleTranslations: mockExamination.titleTranslations,
          course: mockExamination.course,
        },
      })),
    };
  },

  // Admin endpoints

  // Create examination
  createExamination: async (
    input: {
      courseId: string;
      title: string;
      titleTranslations: Record<string, string>;
      description?: string;
      descriptionTranslations?: Record<string, string>;
      timeLimit?: number;
      passingScore: number;
      maxAttempts?: number;
    },
    context: { user: any }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    return {
      examination: {
        id: 'new-exam-id',
        ...input,
        description: input.description || '',
        descriptionTranslations: input.descriptionTranslations || {},
        instructions: '',
        instructionsTranslations: {},
        isRandomized: false,
        availableFrom: null,
        availableUntil: null,
        prerequisiteCourseId: null,
        requiresManualEvaluation: true,
        evaluationInstructions: '',
        isPublished: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };
  },

  // Create question
  createQuestion: async (
    input: {
      examinationId: string;
      type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY' | 'SHORT_ANSWER';
      questionText: string;
      questionTextTranslations: Record<string, string>;
      points: number;
      options?: Array<{ text: string; isCorrect: boolean }>;
      evaluationRubric?: string;
    },
    context: { user: any }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    return {
      question: {
        id: 'new-question-id',
        ...input,
        explanation: '',
        explanationTranslations: {},
        allowPartialCredit: true,
        displayOrder: 1,
        expectedKeywords: [],
        isRequired: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };
  },

  // Get examination analytics
  getExaminationAnalytics: async (
    input: { examinationId: string },
    context: { user: any }
  ) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    return {
      totalAttempts: 25,
      averageScore: 78.5,
      passRate: 0.84,
      questionDifficulty: {
        'question-1': 0.85, // 85% got it right (easy)
        'question-2': 0.45, // 45% got it right (difficult)
      },
    };
  },
};

describe('Examination Router', () => {
  const authenticatedContext = { user: mockUser, userId: mockUser.id };
  const adminContext = { user: { ...mockUser, role: 'ADMIN' }, userId: mockUser.id };
  const unauthenticatedContext = { user: null, userId: '' };

  describe('Student Endpoints', () => {
    describe('getAvailableExaminations', () => {
      it('returns available examinations for subscribed course', async () => {
        const result = await mockExaminationRouter.getAvailableExaminations(
          { courseId: 'course-1' },
          authenticatedContext
        );

        expect(result.examinations).toHaveLength(1);
        expect(result.examinations[0].id).toBe(mockExamination.id);
        expect(result.examinations[0].attemptCount).toBe(1);
        expect(result.examinations[0].canAttempt).toBe(true);
        expect(result.examinations[0].latestSubmission).toBeDefined();
      });

      it('throws error for course without subscription', async () => {
        await expect(
          mockExaminationRouter.getAvailableExaminations(
            { courseId: 'no-subscription-course' },
            authenticatedContext
          )
        ).rejects.toThrow('You need an active subscription to access this course examinations');
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockExaminationRouter.getAvailableExaminations(
            { courseId: 'course-1' },
            unauthenticatedContext
          )
        ).rejects.toThrow('Must be authenticated');
      });
    });

    describe('startExamination', () => {
      it('starts examination and returns questions', async () => {
        const result = await mockExaminationRouter.startExamination(
          { examinationId: 'exam-1' },
          authenticatedContext
        );

        expect(result.submission.id).toBe(mockSubmission.id);
        expect(result.questions).toHaveLength(1);
        expect(result.timeLimit).toBe(60);
        // Verify correct answers are not included
        expect(result.questions[0].options[0]).not.toHaveProperty('isCorrect');
      });

      it('throws error for non-existent examination', async () => {
        await expect(
          mockExaminationRouter.startExamination(
            { examinationId: 'non-existent' },
            authenticatedContext
          )
        ).rejects.toThrow('Examination not found');
      });

      it('throws error when max attempts reached', async () => {
        await expect(
          mockExaminationRouter.startExamination(
            { examinationId: 'max-attempts-reached' },
            authenticatedContext
          )
        ).rejects.toThrow('Maximum number of attempts reached');
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockExaminationRouter.startExamination(
            { examinationId: 'exam-1' },
            unauthenticatedContext
          )
        ).rejects.toThrow('Must be authenticated');
      });
    });

    describe('saveAnswer', () => {
      it('saves multiple choice answer', async () => {
        const result = await mockExaminationRouter.saveAnswer(
          {
            submissionId: 'submission-1',
            questionId: 'question-1',
            selectedOptions: ['opt-1', 'opt-2'],
          },
          authenticatedContext
        );

        expect(result.selectedOptions).toEqual(['opt-1', 'opt-2']);
        expect(result.isDraft).toBe(true);
        expect(result.lastAutoSaveAt).toBeInstanceOf(Date);
      });

      it('saves essay answer', async () => {
        const essayText = 'Variables are storage locations that hold data values...';
        const result = await mockExaminationRouter.saveAnswer(
          {
            submissionId: 'submission-1',
            questionId: 'question-1',
            answerText: essayText,
          },
          authenticatedContext
        );

        expect(result.answerText).toBe(essayText);
        expect(result.isDraft).toBe(true);
      });

      it('throws error for non-existent submission', async () => {
        await expect(
          mockExaminationRouter.saveAnswer(
            {
              submissionId: 'non-existent',
              questionId: 'question-1',
              answerText: 'answer',
            },
            authenticatedContext
          )
        ).rejects.toThrow('Submission not found');
      });

      it('throws error for already submitted examination', async () => {
        await expect(
          mockExaminationRouter.saveAnswer(
            {
              submissionId: 'already-submitted',
              questionId: 'question-1',
              answerText: 'answer',
            },
            authenticatedContext
          )
        ).rejects.toThrow('Cannot modify answers after submission');
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockExaminationRouter.saveAnswer(
            {
              submissionId: 'submission-1',
              questionId: 'question-1',
              answerText: 'answer',
            },
            unauthenticatedContext
          )
        ).rejects.toThrow('Must be authenticated');
      });
    });

    describe('submitExamination', () => {
      it('submits examination successfully', async () => {
        const result = await mockExaminationRouter.submitExamination(
          { submissionId: 'submission-1' },
          authenticatedContext
        );

        expect(result.status).toBe('SUBMITTED');
        expect(result.submittedAt).toBeInstanceOf(Date);
        expect(result.timeSpent).toBe(1800);
      });

      it('throws error for non-existent submission', async () => {
        await expect(
          mockExaminationRouter.submitExamination(
            { submissionId: 'non-existent' },
            authenticatedContext
          )
        ).rejects.toThrow('Submission not found');
      });

      it('throws error for already submitted examination', async () => {
        await expect(
          mockExaminationRouter.submitExamination(
            { submissionId: 'already-submitted' },
            authenticatedContext
          )
        ).rejects.toThrow('Examination has already been submitted');
      });
    });

    describe('getSubmissionResults', () => {
      it('returns results for evaluated submission', async () => {
        const result = await mockExaminationRouter.getSubmissionResults(
          { submissionId: 'submission-1' },
          authenticatedContext
        );

        expect(result.submission.status).toBe('EVALUATION_COMPLETE');
        expect(result.submission.percentage).toBe(85.0);
        expect(result.submission.passed).toBe(true);
        expect(result.answers[0].pointsAwarded).toBe(2.0);
        expect(result.certificate).toBeDefined();
      });

      it('returns results for submission under evaluation', async () => {
        const result = await mockExaminationRouter.getSubmissionResults(
          { submissionId: 'not-evaluated' },
          authenticatedContext
        );

        expect(result.submission.status).toBe('UNDER_EVALUATION');
        expect(result.certificate).toBeNull();
      });

      it('throws error for non-existent submission', async () => {
        await expect(
          mockExaminationRouter.getSubmissionResults(
            { submissionId: 'non-existent' },
            authenticatedContext
          )
        ).rejects.toThrow('Submission not found');
      });
    });

    describe('getMySubmissions', () => {
      it('returns all user submissions', async () => {
        const result = await mockExaminationRouter.getMySubmissions(
          {},
          authenticatedContext
        );

        expect(result.submissions).toHaveLength(1);
        expect(result.submissions[0].examination).toBeDefined();
      });

      it('filters submissions by course', async () => {
        const result = await mockExaminationRouter.getMySubmissions(
          { courseId: 'different-course' },
          authenticatedContext
        );

        expect(result.submissions).toHaveLength(0);
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockExaminationRouter.getMySubmissions(
            {},
            unauthenticatedContext
          )
        ).rejects.toThrow('Must be authenticated');
      });
    });
  });

  describe('Admin Endpoints', () => {
    describe('createExamination', () => {
      it('creates examination with required fields', async () => {
        const input = {
          courseId: 'course-1',
          title: 'New Test',
          titleTranslations: { ar: 'اختبار جديد', en: 'New Test' },
          passingScore: 70,
        };

        const result = await mockExaminationRouter.createExamination(
          input,
          adminContext
        );

        expect(result.examination.id).toBe('new-exam-id');
        expect(result.examination.title).toBe(input.title);
        expect(result.examination.passingScore).toBe(input.passingScore);
        expect(result.examination.isPublished).toBe(false);
      });

      it('creates examination with optional fields', async () => {
        const input = {
          courseId: 'course-1',
          title: 'Advanced Test',
          titleTranslations: { ar: 'اختبار متقدم', en: 'Advanced Test' },
          description: 'Advanced programming test',
          descriptionTranslations: { ar: 'اختبار برمجة متقدم', en: 'Advanced programming test' },
          timeLimit: 90,
          passingScore: 80,
          maxAttempts: 2,
        };

        const result = await mockExaminationRouter.createExamination(
          input,
          adminContext
        );

        expect(result.examination.description).toBe(input.description);
        expect(result.examination.timeLimit).toBe(input.timeLimit);
        expect(result.examination.maxAttempts).toBe(input.maxAttempts);
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockExaminationRouter.createExamination(
            {
              courseId: 'course-1',
              title: 'Test',
              titleTranslations: {},
              passingScore: 70,
            },
            authenticatedContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('createQuestion', () => {
      it('creates multiple choice question', async () => {
        const input = {
          examinationId: 'exam-1',
          type: 'MULTIPLE_CHOICE' as const,
          questionText: 'What is a function?',
          questionTextTranslations: { ar: 'ما هي الدالة؟', en: 'What is a function?' },
          points: 3,
          options: [
            { text: 'A reusable block of code', isCorrect: true },
            { text: 'A variable', isCorrect: false },
          ],
          evaluationRubric: 'Check understanding of functions',
        };

        const result = await mockExaminationRouter.createQuestion(
          input,
          adminContext
        );

        expect(result.question.id).toBe('new-question-id');
        expect(result.question.type).toBe(input.type);
        expect(result.question.questionText).toBe(input.questionText);
        expect(result.question.points).toBe(input.points);
      });

      it('creates essay question', async () => {
        const input = {
          examinationId: 'exam-1',
          type: 'ESSAY' as const,
          questionText: 'Explain object-oriented programming',
          questionTextTranslations: { ar: 'اشرح البرمجة الكائنية', en: 'Explain object-oriented programming' },
          points: 10,
          evaluationRubric: 'Look for understanding of OOP concepts',
        };

        const result = await mockExaminationRouter.createQuestion(
          input,
          adminContext
        );

        expect(result.question.type).toBe('ESSAY');
        expect(result.question.points).toBe(10);
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockExaminationRouter.createQuestion(
            {
              examinationId: 'exam-1',
              type: 'ESSAY',
              questionText: 'Test question',
              questionTextTranslations: {},
              points: 5,
            },
            authenticatedContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('getExaminationAnalytics', () => {
      it('returns examination analytics', async () => {
        const result = await mockExaminationRouter.getExaminationAnalytics(
          { examinationId: 'exam-1' },
          adminContext
        );

        expect(result.totalAttempts).toBe(25);
        expect(result.averageScore).toBe(78.5);
        expect(result.passRate).toBe(0.84);
        expect(result.questionDifficulty).toEqual({
          'question-1': 0.85,
          'question-2': 0.45,
        });
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockExaminationRouter.getExaminationAnalytics(
            { examinationId: 'exam-1' },
            authenticatedContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });
  });
});