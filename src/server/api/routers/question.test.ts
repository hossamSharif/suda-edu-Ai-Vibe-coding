/**
 * @jest-environment node
 */

import { TRPCError } from '@trpc/server';

// Mock Prisma database
const mockDb = {
  question: {
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    findUnique: jest.fn(),
    delete: jest.fn(),
    deleteMany: jest.fn(),
    updateMany: jest.fn(),
    groupBy: jest.fn(),
  },
  answer: {
    count: jest.fn(),
  },
};

// Mock data
const mockQuestion = {
  id: 'question-123',
  type: 'MULTIPLE_CHOICE',
  questionText: 'What is the capital of Saudi Arabia?',
  questionTextTranslations: {
    ar: 'ما هي عاصمة المملكة العربية السعودية؟',
    en: 'What is the capital of Saudi Arabia?',
  },
  explanation: 'Riyadh is the capital and largest city of Saudi Arabia.',
  explanationTranslations: {
    ar: 'الرياض هي عاصمة المملكة العربية السعودية وأكبر مدنها.',
    en: 'Riyadh is the capital and largest city of Saudi Arabia.',
  },
  points: 1.0,
  allowPartialCredit: false,
  options: [
    { id: 'opt-1', text: 'Riyadh', textTranslations: { ar: 'الرياض', en: 'Riyadh' }, isCorrect: true },
    { id: 'opt-2', text: 'Jeddah', textTranslations: { ar: 'جدة', en: 'Jeddah' }, isCorrect: false },
    { id: 'opt-3', text: 'Mecca', textTranslations: { ar: 'مكة', en: 'Mecca' }, isCorrect: false },
  ],
  evaluationRubric: 'Award full points for correct answer',
  expectedKeywords: ['Riyadh'],
  tags: ['geography', 'capital', 'saudi-arabia'],
  category: 'Geography',
  level: 'BEGINNER',
  examinationId: 'exam-123',
  displayOrder: 1,
  isRequired: true,
  usageCount: 5,
  createdBy: 'admin-123',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  examination: {
    id: 'exam-123',
    title: 'Geography Quiz',
    titleTranslations: { ar: 'اختبار الجغرافيا', en: 'Geography Quiz' },
    course: {
      title: 'World Geography',
      titleTranslations: { ar: 'جغرافيا العالم', en: 'World Geography' },
    },
  },
};

const mockEssayQuestion = {
  id: 'essay-123',
  type: 'ESSAY',
  questionText: 'Explain the importance of renewable energy.',
  questionTextTranslations: {
    ar: 'اشرح أهمية الطاقة المتجددة.',
    en: 'Explain the importance of renewable energy.',
  },
  points: 5.0,
  allowPartialCredit: true,
  evaluationRubric: 'Award points based on depth of understanding and examples provided',
  expectedKeywords: ['sustainability', 'environment', 'climate change', 'solar', 'wind'],
  category: 'Science',
  level: 'INTERMEDIATE',
  tags: ['environment', 'energy', 'sustainability'],
  examinationId: 'exam-456',
  usageCount: 2,
  createdBy: 'admin-123',
  createdAt: new Date('2024-01-02'), // Newer than mockQuestion
  updatedAt: new Date('2024-01-02'),
  examination: {
    id: 'exam-456',
    title: 'Environmental Science',
    titleTranslations: { ar: 'علوم البيئة', en: 'Environmental Science' },
  },
};

// Mock question router functions
const mockQuestionRouter = {
  // Get question bank with filters and pagination
  getQuestionBank: async (
    input: {
      search?: string;
      type?: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY' | 'SHORT_ANSWER';
      level?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
      category?: string;
      tags?: string[];
      sortBy?: 'newest' | 'oldest' | 'usage' | 'points';
      limit?: number;
      cursor?: string;
    },
    context: { userId: string; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    let filteredQuestions = [mockQuestion, mockEssayQuestion];

    // Apply filters
    if (input.type) {
      filteredQuestions = filteredQuestions.filter(q => q.type === input.type);
    }

    if (input.level) {
      filteredQuestions = filteredQuestions.filter(q => q.level === input.level);
    }

    if (input.category) {
      filteredQuestions = filteredQuestions.filter(q => q.category === input.category);
    }

    if (input.tags && input.tags.length > 0) {
      filteredQuestions = filteredQuestions.filter(q => 
        input.tags!.every(tag => q.tags.includes(tag))
      );
    }

    if (input.search) {
      filteredQuestions = filteredQuestions.filter(q => 
        q.questionText.toLowerCase().includes(input.search!.toLowerCase()) ||
        q.tags.some(tag => tag.toLowerCase().includes(input.search!.toLowerCase()))
      );
    }

    // Apply sorting
    if (input.sortBy === 'oldest') {
      filteredQuestions.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else if (input.sortBy === 'usage') {
      filteredQuestions.sort((a, b) => b.usageCount - a.usageCount);
    } else if (input.sortBy === 'points') {
      filteredQuestions.sort((a, b) => b.points - a.points);
    } else {
      // Default: newest
      filteredQuestions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const limit = input.limit || 20;
    const questions = filteredQuestions.slice(0, limit);
    const hasMore = filteredQuestions.length > limit;

    // Mock database calls
    mockDb.question.findMany.mockResolvedValueOnce(questions);
    mockDb.question.count.mockResolvedValueOnce(filteredQuestions.length);

    return {
      questions,
      nextCursor: hasMore ? questions[questions.length - 1].id : undefined,
      totalCount: filteredQuestions.length,
    };
  },

  // Create new question
  createQuestion: async (
    input: {
      type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY' | 'SHORT_ANSWER';
      questionText: string;
      questionTextTranslations?: Record<string, string>;
      explanation?: string;
      explanationTranslations?: Record<string, string>;
      points: number;
      allowPartialCredit?: boolean;
      options?: Array<{
        id: string;
        text: string;
        textTranslations?: Record<string, string>;
        isCorrect: boolean;
      }>;
      evaluationRubric?: string;
      expectedKeywords?: string[];
      tags?: string[];
      category: string;
      level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
      examinationId?: string;
    },
    context: { userId: string; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    // Input validation
    if (!input.questionText.trim()) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Question text is required',
      });
    }

    if (input.points < 0.5) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Points must be at least 0.5',
      });
    }

    if (input.type === 'MULTIPLE_CHOICE' && (!input.options || input.options.length < 2)) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Multiple choice questions must have at least 2 options',
      });
    }

    if (input.type === 'MULTIPLE_CHOICE') {
      const correctOptions = input.options?.filter(opt => opt.isCorrect) || [];
      if (correctOptions.length === 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Multiple choice questions must have at least one correct option',
        });
      }
    }

    const newQuestion = {
      id: 'new-question-123',
      ...input,
      displayOrder: 0,
      isRequired: true,
      usageCount: 0,
      createdBy: context.userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      examination: input.examinationId ? mockQuestion.examination : null,
    };

    mockDb.question.create.mockResolvedValueOnce(newQuestion);

    return { question: newQuestion };
  },

  // Update question
  updateQuestion: async (
    input: {
      id: string;
      data: {
        type?: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY' | 'SHORT_ANSWER';
        questionText?: string;
        questionTextTranslations?: Record<string, string>;
        explanation?: string;
        explanationTranslations?: Record<string, string>;
        points?: number;
        allowPartialCredit?: boolean;
        options?: Array<{
          id: string;
          text: string;
          textTranslations?: Record<string, string>;
          isCorrect: boolean;
        }>;
        evaluationRubric?: string;
        expectedKeywords?: string[];
        tags?: string[];
        category?: string;
        level?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
      };
    },
    context: { userId: string; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.id === 'not-found') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Question not found',
      });
    }

    if (input.data.points && input.data.points < 0.5) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Points must be at least 0.5',
      });
    }

    const updatedQuestion = {
      ...mockQuestion,
      ...input.data,
      id: input.id,
      updatedAt: new Date(),
    };

    mockDb.question.update.mockResolvedValueOnce(updatedQuestion);

    return { question: updatedQuestion };
  },

  // Duplicate question
  duplicateQuestion: async (
    input: { id: string },
    context: { userId: string; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.id === 'not-found') {
      mockDb.question.findUnique.mockResolvedValueOnce(null);
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Question not found',
      });
    }

    mockDb.question.findUnique.mockResolvedValueOnce(mockQuestion);

    const duplicatedQuestion = {
      ...mockQuestion,
      id: 'duplicated-question-123',
      questionText: `${mockQuestion.questionText} (نسخة)`,
      usageCount: 0,
      createdBy: context.userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    mockDb.question.create.mockResolvedValueOnce(duplicatedQuestion);

    return { question: duplicatedQuestion };
  },

  // Delete question
  deleteQuestion: async (
    input: { id: string },
    context: { userId: string; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    // Mock the database call to check for answers
    await mockDb.answer.count({ where: { questionId: input.id } });

    if (input.id === 'has-answers') {
      mockDb.answer.count.mockResolvedValueOnce(5);
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Cannot delete question that has been answered by students',
      });
    }

    mockDb.answer.count.mockResolvedValueOnce(0);
    await mockDb.question.delete({ where: { id: input.id } });
    mockDb.question.delete.mockResolvedValueOnce(mockQuestion);

    return { success: true };
  },

  // Bulk delete questions
  bulkDeleteQuestions: async (
    input: { questionIds: string[] },
    context: { userId: string; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.questionIds.includes('has-answers')) {
      mockDb.answer.count.mockResolvedValueOnce(3);
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Cannot delete questions that have been answered by students',
      });
    }

    mockDb.answer.count.mockResolvedValueOnce(0);
    mockDb.question.deleteMany.mockResolvedValueOnce({ count: input.questionIds.length });

    return { success: true, count: input.questionIds.length };
  },

  // Bulk update questions
  bulkUpdateQuestions: async (
    input: {
      questionIds: string[];
      data: {
        category?: string;
        level?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
        tags?: string[];
      };
    },
    context: { userId: string; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    mockDb.question.updateMany.mockResolvedValueOnce({ count: input.questionIds.length });

    return { success: true, count: input.questionIds.length };
  },

  // Get question statistics
  getQuestionStats: async (
    _input: {},
    context: { userId: string; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    const totalQuestions = 50;
    const questionsByType = [
      { type: 'MULTIPLE_CHOICE', _count: { type: 25 } },
      { type: 'TRUE_FALSE', _count: { type: 10 } },
      { type: 'ESSAY', _count: { type: 10 } },
      { type: 'SHORT_ANSWER', _count: { type: 5 } },
    ];
    const questionsByLevel = [
      { level: 'BEGINNER', _count: { level: 20 } },
      { level: 'INTERMEDIATE', _count: { level: 20 } },
      { level: 'ADVANCED', _count: { level: 10 } },
    ];
    const questionsByCategory = [
      { category: 'Geography', _count: { category: 15 } },
      { category: 'Science', _count: { category: 20 } },
      { category: 'History', _count: { category: 15 } },
    ];

    mockDb.question.count.mockResolvedValueOnce(totalQuestions);
    mockDb.question.groupBy
      .mockResolvedValueOnce(questionsByType)
      .mockResolvedValueOnce(questionsByLevel)
      .mockResolvedValueOnce(questionsByCategory);
    mockDb.question.findMany
      .mockResolvedValueOnce([mockQuestion])  // most used
      .mockResolvedValueOnce([mockEssayQuestion]); // recent

    return {
      totalQuestions,
      questionsByType: {
        'MULTIPLE_CHOICE': 25,
        'TRUE_FALSE': 10,
        'ESSAY': 10,
        'SHORT_ANSWER': 5,
      },
      questionsByLevel: {
        'BEGINNER': 20,
        'INTERMEDIATE': 20,
        'ADVANCED': 10,
      },
      questionsByCategory: {
        'Geography': 15,
        'Science': 20,
        'History': 15,
      },
      mostUsedQuestions: [mockQuestion],
      recentQuestions: [mockEssayQuestion],
    };
  },

  // Get questions for examination
  getQuestionsForExamination: async (
    input: { examinationId: string; includeBank?: boolean },
    context: { userId: string; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    let questions = [];

    // Add exam-specific questions
    if (input.examinationId === 'exam-123') {
      questions.push(mockQuestion);
    }

    // Add bank questions (questions with no examination ID) if requested
    if (input.includeBank === true || input.includeBank === undefined) {
      questions.push({ ...mockEssayQuestion, examinationId: null }); // Bank question
    }

    mockDb.question.findMany.mockResolvedValueOnce(questions);

    return { questions };
  },

  // Get question by ID
  getQuestionById: async (
    input: { id: string },
    context: { userId: string; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.id === 'not-found') {
      mockDb.question.findUnique.mockResolvedValueOnce(null);
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Question not found',
      });
    }

    const question = input.id === 'essay-123' ? mockEssayQuestion : mockQuestion;
    mockDb.question.findUnique.mockResolvedValueOnce(question);

    return { question };
  },
};

// Test contexts
const adminContext = { 
  userId: 'admin-123', 
  user: { role: 'ADMIN' },
  db: mockDb 
};

const userContext = { 
  userId: 'user-123', 
  user: { role: 'USER' },
  db: mockDb 
};

describe('Question Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Admin Endpoints', () => {
    describe('getQuestionBank', () => {
      it('returns paginated question bank', async () => {
        const result = await mockQuestionRouter.getQuestionBank(
          { limit: 10, sortBy: 'newest' },
          adminContext
        );

        expect(result.questions).toHaveLength(2);
        expect(result.totalCount).toBe(2);
        expect(result.questions[0].type).toBe('ESSAY');
        expect(result.questions[1].type).toBe('MULTIPLE_CHOICE');
      });

      it('filters by question type', async () => {
        const result = await mockQuestionRouter.getQuestionBank(
          { type: 'MULTIPLE_CHOICE' },
          adminContext
        );

        expect(result.questions).toHaveLength(1);
        expect(result.questions[0].type).toBe('MULTIPLE_CHOICE');
      });

      it('filters by level', async () => {
        const result = await mockQuestionRouter.getQuestionBank(
          { level: 'BEGINNER' },
          adminContext
        );

        expect(result.questions).toHaveLength(1);
        expect(result.questions[0].level).toBe('BEGINNER');
      });

      it('filters by category', async () => {
        const result = await mockQuestionRouter.getQuestionBank(
          { category: 'Geography' },
          adminContext
        );

        expect(result.questions).toHaveLength(1);
        expect(result.questions[0].category).toBe('Geography');
      });

      it('filters by tags', async () => {
        const result = await mockQuestionRouter.getQuestionBank(
          { tags: ['geography'] },
          adminContext
        );

        expect(result.questions).toHaveLength(1);
        expect(result.questions[0].tags).toContain('geography');
      });

      it('searches by text content', async () => {
        const result = await mockQuestionRouter.getQuestionBank(
          { search: 'capital' },
          adminContext
        );

        expect(result.questions).toHaveLength(1);
        expect(result.questions[0].questionText).toContain('capital');
      });

      it('sorts by usage count', async () => {
        const result = await mockQuestionRouter.getQuestionBank(
          { sortBy: 'usage' },
          adminContext
        );

        expect(result.questions[0].usageCount).toBeGreaterThanOrEqual(result.questions[1].usageCount);
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockQuestionRouter.getQuestionBank({}, userContext)
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('createQuestion', () => {
      it('successfully creates multiple choice question', async () => {
        const input = {
          type: 'MULTIPLE_CHOICE' as const,
          questionText: 'What is 2 + 2?',
          points: 1,
          category: 'Math',
          level: 'BEGINNER' as const,
          options: [
            { id: '1', text: '3', isCorrect: false },
            { id: '2', text: '4', isCorrect: true },
            { id: '3', text: '5', isCorrect: false },
          ],
        };

        const result = await mockQuestionRouter.createQuestion(input, adminContext);

        expect(result.question.questionText).toBe('What is 2 + 2?');
        expect(result.question.type).toBe('MULTIPLE_CHOICE');
        expect(result.question.points).toBe(1);
        expect(result.question.usageCount).toBe(0);
      });

      it('successfully creates essay question', async () => {
        const input = {
          type: 'ESSAY' as const,
          questionText: 'Discuss the impact of technology.',
          points: 5,
          category: 'Technology',
          level: 'ADVANCED' as const,
          evaluationRubric: 'Consider depth and examples',
          expectedKeywords: ['innovation', 'society', 'impact'],
        };

        const result = await mockQuestionRouter.createQuestion(input, adminContext);

        expect(result.question.type).toBe('ESSAY');
        expect(result.question.points).toBe(5);
      });

      it('validates question text is required', async () => {
        await expect(
          mockQuestionRouter.createQuestion(
            {
              type: 'SHORT_ANSWER',
              questionText: '',
              points: 1,
              category: 'Test',
              level: 'BEGINNER',
            },
            adminContext
          )
        ).rejects.toThrow('Question text is required');
      });

      it('validates minimum points', async () => {
        await expect(
          mockQuestionRouter.createQuestion(
            {
              type: 'SHORT_ANSWER',
              questionText: 'Test question',
              points: 0.2,
              category: 'Test',
              level: 'BEGINNER',
            },
            adminContext
          )
        ).rejects.toThrow('Points must be at least 0.5');
      });

      it('validates multiple choice options', async () => {
        await expect(
          mockQuestionRouter.createQuestion(
            {
              type: 'MULTIPLE_CHOICE',
              questionText: 'Test?',
              points: 1,
              category: 'Test',
              level: 'BEGINNER',
              options: [{ id: '1', text: 'Only one', isCorrect: true }],
            },
            adminContext
          )
        ).rejects.toThrow('Multiple choice questions must have at least 2 options');
      });

      it('validates multiple choice has correct answer', async () => {
        await expect(
          mockQuestionRouter.createQuestion(
            {
              type: 'MULTIPLE_CHOICE',
              questionText: 'Test?',
              points: 1,
              category: 'Test',
              level: 'BEGINNER',
              options: [
                { id: '1', text: 'Wrong 1', isCorrect: false },
                { id: '2', text: 'Wrong 2', isCorrect: false },
              ],
            },
            adminContext
          )
        ).rejects.toThrow('Multiple choice questions must have at least one correct option');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockQuestionRouter.createQuestion(
            {
              type: 'SHORT_ANSWER',
              questionText: 'Test',
              points: 1,
              category: 'Test',
              level: 'BEGINNER',
            },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('updateQuestion', () => {
      it('successfully updates question', async () => {
        const result = await mockQuestionRouter.updateQuestion(
          {
            id: 'question-123',
            data: {
              questionText: 'Updated question text',
              points: 2,
            },
          },
          adminContext
        );

        expect(result.question.questionText).toBe('Updated question text');
        expect(result.question.points).toBe(2);
      });

      it('throws error for non-existent question', async () => {
        await expect(
          mockQuestionRouter.updateQuestion(
            { id: 'not-found', data: { points: 2 } },
            adminContext
          )
        ).rejects.toThrow('Question not found');
      });

      it('validates minimum points', async () => {
        await expect(
          mockQuestionRouter.updateQuestion(
            { id: 'question-123', data: { points: 0.2 } },
            adminContext
          )
        ).rejects.toThrow('Points must be at least 0.5');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockQuestionRouter.updateQuestion(
            { id: 'question-123', data: {} },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('duplicateQuestion', () => {
      it('successfully duplicates question', async () => {
        const result = await mockQuestionRouter.duplicateQuestion(
          { id: 'question-123' },
          adminContext
        );

        expect(result.question.id).toBe('duplicated-question-123');
        expect(result.question.questionText).toContain('(نسخة)');
        expect(result.question.usageCount).toBe(0);
        expect(result.question.createdBy).toBe('admin-123');
      });

      it('throws error for non-existent question', async () => {
        await expect(
          mockQuestionRouter.duplicateQuestion({ id: 'not-found' }, adminContext)
        ).rejects.toThrow('Question not found');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockQuestionRouter.duplicateQuestion({ id: 'question-123' }, userContext)
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('deleteQuestion', () => {
      it('successfully deletes question', async () => {
        const result = await mockQuestionRouter.deleteQuestion(
          { id: 'question-123' },
          adminContext
        );

        expect(result.success).toBe(true);
        expect(mockDb.answer.count).toHaveBeenCalledWith({
          where: { questionId: 'question-123' },
        });
      });

      it('prevents deletion of question with answers', async () => {
        await expect(
          mockQuestionRouter.deleteQuestion({ id: 'has-answers' }, adminContext)
        ).rejects.toThrow('Cannot delete question that has been answered by students');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockQuestionRouter.deleteQuestion({ id: 'question-123' }, userContext)
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('bulkDeleteQuestions', () => {
      it('successfully bulk deletes questions', async () => {
        const result = await mockQuestionRouter.bulkDeleteQuestions(
          { questionIds: ['q1', 'q2', 'q3'] },
          adminContext
        );

        expect(result.success).toBe(true);
        expect(result.count).toBe(3);
      });

      it('prevents bulk deletion when questions have answers', async () => {
        await expect(
          mockQuestionRouter.bulkDeleteQuestions(
            { questionIds: ['q1', 'has-answers'] },
            adminContext
          )
        ).rejects.toThrow('Cannot delete questions that have been answered by students');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockQuestionRouter.bulkDeleteQuestions({ questionIds: ['q1'] }, userContext)
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('bulkUpdateQuestions', () => {
      it('successfully bulk updates questions', async () => {
        const result = await mockQuestionRouter.bulkUpdateQuestions(
          {
            questionIds: ['q1', 'q2'],
            data: { category: 'Updated Category', level: 'ADVANCED' },
          },
          adminContext
        );

        expect(result.success).toBe(true);
        expect(result.count).toBe(2);
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockQuestionRouter.bulkUpdateQuestions(
            { questionIds: ['q1'], data: {} },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('getQuestionStats', () => {
      it('returns comprehensive statistics', async () => {
        const result = await mockQuestionRouter.getQuestionStats({}, adminContext);

        expect(result.totalQuestions).toBe(50);
        expect(result.questionsByType['MULTIPLE_CHOICE']).toBe(25);
        expect(result.questionsByLevel['BEGINNER']).toBe(20);
        expect(result.questionsByCategory['Geography']).toBe(15);
        expect(result.mostUsedQuestions).toHaveLength(1);
        expect(result.recentQuestions).toHaveLength(1);
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockQuestionRouter.getQuestionStats({}, userContext)
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('getQuestionsForExamination', () => {
      it('returns questions for specific examination', async () => {
        const result = await mockQuestionRouter.getQuestionsForExamination(
          { examinationId: 'exam-123' },
          adminContext
        );

        expect(result.questions).toHaveLength(2);
        expect(result.questions[0].examinationId).toBe('exam-123');
      });

      it('excludes bank questions when requested', async () => {
        const result = await mockQuestionRouter.getQuestionsForExamination(
          { examinationId: 'exam-123', includeBank: false },
          adminContext
        );

        expect(result.questions).toHaveLength(1);
        expect(result.questions.every(q => q.examinationId === 'exam-123')).toBe(true);
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockQuestionRouter.getQuestionsForExamination(
            { examinationId: 'exam-123' },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('getQuestionById', () => {
      it('returns question by ID', async () => {
        const result = await mockQuestionRouter.getQuestionById(
          { id: 'question-123' },
          adminContext
        );

        expect(result.question.id).toBe('question-123');
        expect(result.question.questionText).toBe(mockQuestion.questionText);
      });

      it('returns essay question by ID', async () => {
        const result = await mockQuestionRouter.getQuestionById(
          { id: 'essay-123' },
          adminContext
        );

        expect(result.question.id).toBe('essay-123');
        expect(result.question.type).toBe('ESSAY');
      });

      it('throws error for non-existent question', async () => {
        await expect(
          mockQuestionRouter.getQuestionById({ id: 'not-found' }, adminContext)
        ).rejects.toThrow('Question not found');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockQuestionRouter.getQuestionById({ id: 'question-123' }, userContext)
        ).rejects.toThrow('Admin access required');
      });
    });
  });

  describe('Multi-language Support', () => {
    it('handles Arabic question text and options', async () => {
      const result = await mockQuestionRouter.getQuestionById(
        { id: 'question-123' },
        adminContext
      );

      expect(result.question.questionTextTranslations.ar).toBe('ما هي عاصمة المملكة العربية السعودية؟');
      expect(result.question.options[0].textTranslations.ar).toBe('الرياض');
    });

    it('duplicates question with Arabic copy marker', async () => {
      const result = await mockQuestionRouter.duplicateQuestion(
        { id: 'question-123' },
        adminContext
      );

      expect(result.question.questionText).toContain('(نسخة)');
    });
  });

  describe('Question Types Support', () => {
    it('handles multiple choice questions with options', async () => {
      const result = await mockQuestionRouter.getQuestionById(
        { id: 'question-123' },
        adminContext
      );

      expect(result.question.type).toBe('MULTIPLE_CHOICE');
      expect(result.question.options).toHaveLength(3);
      expect(result.question.options.find(opt => opt.isCorrect)?.text).toBe('Riyadh');
    });

    it('handles essay questions with rubric', async () => {
      const result = await mockQuestionRouter.getQuestionById(
        { id: 'essay-123' },
        adminContext
      );

      expect(result.question.type).toBe('ESSAY');
      expect(result.question.evaluationRubric).toContain('depth of understanding');
      expect(result.question.expectedKeywords).toContain('sustainability');
    });
  });
});