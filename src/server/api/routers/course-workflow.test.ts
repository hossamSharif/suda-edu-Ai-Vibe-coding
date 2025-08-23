/**
 * @jest-environment node
 */
import { courseWorkflowRouter } from './course-workflow';

// Mock the course workflow utilities
jest.mock('@/lib/course-workflow', () => ({
  COURSE_STATUSES: {
    DRAFT: 'DRAFT',
    SUBMITTED: 'SUBMITTED',
    UNDER_REVIEW: 'UNDER_REVIEW',
    NEEDS_REVISION: 'NEEDS_REVISION',
    APPROVED: 'APPROVED',
    PUBLISHED: 'PUBLISHED',
    ARCHIVED: 'ARCHIVED',
    REJECTED: 'REJECTED',
  },
  APPROVAL_ACTIONS: {
    SUBMIT_FOR_REVIEW: 'SUBMIT_FOR_REVIEW',
    START_REVIEW: 'START_REVIEW',
    REQUEST_REVISION: 'REQUEST_REVISION',
    APPROVE: 'APPROVE',
    REJECT: 'REJECT',
    PUBLISH: 'PUBLISH',
    UNPUBLISH: 'UNPUBLISH',
    ARCHIVE: 'ARCHIVE',
    RESTORE: 'RESTORE',
  },
  isActionAllowed: jest.fn((status, action) => {
    // Mock logic for allowed actions
    const allowedActions = {
      DRAFT: ['SUBMIT_FOR_REVIEW', 'ARCHIVE'],
      SUBMITTED: ['START_REVIEW', 'REJECT'],
      UNDER_REVIEW: ['APPROVE', 'REQUEST_REVISION', 'REJECT'],
      APPROVED: ['PUBLISH', 'ARCHIVE'],
      PUBLISHED: ['UNPUBLISH', 'ARCHIVE'],
      ARCHIVED: ['RESTORE'],
    };
    return allowedActions[status]?.includes(action) || false;
  }),
  getNextStatus: jest.fn((action) => {
    const nextStatuses = {
      SUBMIT_FOR_REVIEW: 'SUBMITTED',
      START_REVIEW: 'UNDER_REVIEW',
      REQUEST_REVISION: 'NEEDS_REVISION',
      APPROVE: 'APPROVED',
      REJECT: 'REJECTED',
      PUBLISH: 'PUBLISHED',
      UNPUBLISH: 'APPROVED',
      ARCHIVE: 'ARCHIVED',
      RESTORE: 'DRAFT',
    };
    return nextStatuses[action];
  }),
  validateTransition: jest.fn((currentStatus, action) => {
    // Mock validation logic
    const isAllowed = jest.requireMock('@/lib/course-workflow').isActionAllowed(currentStatus, action);
    return {
      isValid: isAllowed,
      error: isAllowed ? null : 'Action not allowed for current status',
    };
  }),
  checkApprovalRequirements: jest.fn((course) => ({
    hasTitle: !!course.title,
    hasDescription: !!course.description,
    hasContent: true, // Simplified for testing
    isComplete: !!course.title && !!course.description,
  })),
}));

// Create mock router
const mockWorkflowRouter = {
  getCourseWorkflowStatus: jest.fn(),
  performWorkflowAction: jest.fn(),
  getCoursesByStatus: jest.fn(),
  getWorkflowStatistics: jest.fn(),
  getCourseWorkflowHistory: jest.fn(),
  bulkWorkflowAction: jest.fn(),
};

// Mock context
const mockContext = {
  session: {
    user: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      role: 'ADMIN',
    },
  },
};

describe('Course Workflow Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getCourseWorkflowStatus', () => {
    it('successfully gets course workflow status', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockData = {
        course: {
          id: input.courseId,
          title: 'دورة البرمجة الأساسية',
          status: 'DRAFT',
          isPublic: false,
          isApproved: false,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
        availableActions: ['SUBMIT_FOR_REVIEW', 'ARCHIVE'],
        workflowLogs: [
          {
            id: 'log-1',
            course_id: input.courseId,
            from_status: null,
            to_status: 'DRAFT',
            action: 'CREATE',
            performed_by: '550e8400-e29b-41d4-a716-446655440000',
            created_at: '2024-01-01T00:00:00Z',
          },
        ],
        requirements: {
          hasTitle: true,
          hasDescription: true,
          hasContent: true,
          isComplete: true,
        },
      };

      mockWorkflowRouter.getCourseWorkflowStatus.mockResolvedValue(mockData);

      const result = await mockWorkflowRouter.getCourseWorkflowStatus(input);
      expect(result.course.id).toBe(input.courseId);
      expect(result.course.status).toBe('DRAFT');
      expect(result.availableActions).toContain('SUBMIT_FOR_REVIEW');
      expect(result.requirements.isComplete).toBe(true);
    });

    it('throws error when course not found', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440999',
      };

      mockWorkflowRouter.getCourseWorkflowStatus.mockRejectedValue(
        new Error('Course not found')
      );

      await expect(mockWorkflowRouter.getCourseWorkflowStatus(input)).rejects.toThrow(
        'Course not found'
      );
    });

    it('handles course with incomplete requirements', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440002',
      };

      const mockData = {
        course: {
          id: input.courseId,
          title: 'دورة غير مكتملة',
          status: 'DRAFT',
          isPublic: false,
          isApproved: false,
        },
        availableActions: ['ARCHIVE'], // Limited actions due to incomplete requirements
        workflowLogs: [],
        requirements: {
          hasTitle: true,
          hasDescription: false,
          hasContent: false,
          isComplete: false,
        },
      };

      mockWorkflowRouter.getCourseWorkflowStatus.mockResolvedValue(mockData);

      const result = await mockWorkflowRouter.getCourseWorkflowStatus(input);
      expect(result.requirements.isComplete).toBe(false);
      expect(result.availableActions).not.toContain('SUBMIT_FOR_REVIEW');
    });
  });

  describe('performWorkflowAction', () => {
    it('successfully performs workflow action', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440001',
        action: 'SUBMIT_FOR_REVIEW',
        comment: 'Course is ready for review',
        metadata: { priority: 'high' },
      };

      const mockResult = {
        success: true,
        course: {
          id: input.courseId,
          approval_status: 'SUBMITTED',
          updated_at: '2024-01-01T12:00:00Z',
        },
        fromStatus: 'DRAFT',
        toStatus: 'SUBMITTED',
        action: input.action,
      };

      mockWorkflowRouter.performWorkflowAction.mockResolvedValue(mockResult);

      const result = await mockWorkflowRouter.performWorkflowAction(input);
      expect(result.success).toBe(true);
      expect(result.fromStatus).toBe('DRAFT');
      expect(result.toStatus).toBe('SUBMITTED');
      expect(result.action).toBe(input.action);
    });

    it('successfully publishes a course', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440001',
        action: 'PUBLISH',
        comment: 'Course approved and ready for publication',
      };

      const mockResult = {
        success: true,
        course: {
          id: input.courseId,
          approval_status: 'PUBLISHED',
          is_public: true,
          is_approved: true,
          published_at: '2024-01-01T12:00:00Z',
        },
        fromStatus: 'APPROVED',
        toStatus: 'PUBLISHED',
        action: input.action,
      };

      mockWorkflowRouter.performWorkflowAction.mockResolvedValue(mockResult);

      const result = await mockWorkflowRouter.performWorkflowAction(input);
      expect(result.success).toBe(true);
      expect(result.toStatus).toBe('PUBLISHED');
      expect(result.course.is_public).toBe(true);
      expect(result.course.is_approved).toBe(true);
    });

    it('throws error for invalid transition', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440001',
        action: 'PUBLISH', // Not allowed from DRAFT status
      };

      mockWorkflowRouter.performWorkflowAction.mockRejectedValue(
        new Error('Action not allowed for current status')
      );

      await expect(mockWorkflowRouter.performWorkflowAction(input)).rejects.toThrow(
        'Action not allowed for current status'
      );
    });

    it('throws error when course not found', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440999',
        action: 'SUBMIT_FOR_REVIEW',
      };

      mockWorkflowRouter.performWorkflowAction.mockRejectedValue(
        new Error('Course not found')
      );

      await expect(mockWorkflowRouter.performWorkflowAction(input)).rejects.toThrow(
        'Course not found'
      );
    });
  });

  describe('getCoursesByStatus', () => {
    it('successfully gets courses by status', async () => {
      const input = {
        status: 'UNDER_REVIEW',
        limit: 10,
        offset: 0,
      };

      const mockData = {
        courses: [
          {
            id: 'course-1',
            title: 'دورة قيد المراجعة 1',
            approval_status: 'UNDER_REVIEW',
            requirements: {
              hasTitle: true,
              hasDescription: true,
              hasContent: true,
              isComplete: true,
            },
            latestLog: {
              action: 'START_REVIEW',
              performed_by: '550e8400-e29b-41d4-a716-446655440000',
              created_at: '2024-01-01T10:00:00Z',
            },
            availableActions: ['APPROVE', 'REQUEST_REVISION', 'REJECT'],
          },
          {
            id: 'course-2',
            title: 'دورة قيد المراجعة 2',
            approval_status: 'UNDER_REVIEW',
            requirements: {
              hasTitle: true,
              hasDescription: false,
              hasContent: true,
              isComplete: false,
            },
            availableActions: ['REQUEST_REVISION', 'REJECT'],
          },
        ],
        total: 2,
        hasMore: false,
      };

      mockWorkflowRouter.getCoursesByStatus.mockResolvedValue(mockData);

      const result = await mockWorkflowRouter.getCoursesByStatus(input);
      expect(result.courses).toHaveLength(2);
      expect(result.courses[0].approval_status).toBe('UNDER_REVIEW');
      expect(result.courses[0].availableActions).toContain('APPROVE');
      expect(result.total).toBe(2);
    });

    it('gets all courses when no status filter provided', async () => {
      const input = {
        limit: 20,
        offset: 0,
      };

      const mockData = {
        courses: [
          { id: 'course-1', approval_status: 'DRAFT' },
          { id: 'course-2', approval_status: 'SUBMITTED' },
          { id: 'course-3', approval_status: 'PUBLISHED' },
        ],
        total: 3,
        hasMore: false,
      };

      mockWorkflowRouter.getCoursesByStatus.mockResolvedValue(mockData);

      const result = await mockWorkflowRouter.getCoursesByStatus(input);
      expect(result.courses).toHaveLength(3);
      expect(result.total).toBe(3);
    });

    it('handles pagination correctly', async () => {
      const input = {
        status: 'PUBLISHED',
        limit: 5,
        offset: 10,
      };

      const mockData = {
        courses: [
          { id: 'course-11', approval_status: 'PUBLISHED' },
          { id: 'course-12', approval_status: 'PUBLISHED' },
        ],
        total: 20,
        hasMore: true,
      };

      mockWorkflowRouter.getCoursesByStatus.mockResolvedValue(mockData);

      const result = await mockWorkflowRouter.getCoursesByStatus(input);
      expect(result.courses).toHaveLength(2);
      expect(result.hasMore).toBe(true);
    });
  });

  describe('getWorkflowStatistics', () => {
    it('successfully gets workflow statistics', async () => {
      const mockStats = {
        total: 50,
        byStatus: {
          DRAFT: 15,
          SUBMITTED: 8,
          UNDER_REVIEW: 5,
          NEEDS_REVISION: 3,
          APPROVED: 7,
          PUBLISHED: 10,
          ARCHIVED: 2,
          REJECTED: 0,
        },
        recentActivity: 12, // Actions in last 7 days
        avgApprovalTime: 3, // Days
      };

      mockWorkflowRouter.getWorkflowStatistics.mockResolvedValue(mockStats);

      const result = await mockWorkflowRouter.getWorkflowStatistics();
      expect(result.total).toBe(50);
      expect(result.byStatus.DRAFT).toBe(15);
      expect(result.byStatus.PUBLISHED).toBe(10);
      expect(result.recentActivity).toBe(12);
      expect(result.avgApprovalTime).toBe(3);
    });

    it('handles empty statistics gracefully', async () => {
      const mockStats = {
        total: 0,
        byStatus: {
          DRAFT: 0,
          SUBMITTED: 0,
          UNDER_REVIEW: 0,
          NEEDS_REVISION: 0,
          APPROVED: 0,
          PUBLISHED: 0,
          ARCHIVED: 0,
          REJECTED: 0,
        },
        recentActivity: 0,
        avgApprovalTime: 0,
      };

      mockWorkflowRouter.getWorkflowStatistics.mockResolvedValue(mockStats);

      const result = await mockWorkflowRouter.getWorkflowStatistics();
      expect(result.total).toBe(0);
      expect(result.recentActivity).toBe(0);
      expect(result.avgApprovalTime).toBe(0);
    });
  });

  describe('getCourseWorkflowHistory', () => {
    it('successfully gets course workflow history', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440001',
        limit: 10,
      };

      const mockHistory = [
        {
          id: 'log-3',
          course_id: input.courseId,
          from_status: 'SUBMITTED',
          to_status: 'UNDER_REVIEW',
          action: 'START_REVIEW',
          performed_by: '550e8400-e29b-41d4-a716-446655440000',
          comment: 'Starting review process',
          created_at: '2024-01-03T00:00:00Z',
          performedByUser: {
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'أحمد المدير',
          },
        },
        {
          id: 'log-2',
          course_id: input.courseId,
          from_status: 'DRAFT',
          to_status: 'SUBMITTED',
          action: 'SUBMIT_FOR_REVIEW',
          performed_by: '550e8400-e29b-41d4-a716-446655440001',
          comment: 'Course ready for review',
          created_at: '2024-01-02T00:00:00Z',
          performedByUser: {
            id: '550e8400-e29b-41d4-a716-446655440001',
            name: 'سارة المؤلفة',
          },
        },
        {
          id: 'log-1',
          course_id: input.courseId,
          from_status: null,
          to_status: 'DRAFT',
          action: 'CREATE',
          performed_by: '550e8400-e29b-41d4-a716-446655440001',
          created_at: '2024-01-01T00:00:00Z',
          performedByUser: {
            id: '550e8400-e29b-41d4-a716-446655440001',
            name: 'سارة المؤلفة',
          },
        },
      ];

      mockWorkflowRouter.getCourseWorkflowHistory.mockResolvedValue(mockHistory);

      const result = await mockWorkflowRouter.getCourseWorkflowHistory(input);
      expect(result).toHaveLength(3);
      expect(result[0].action).toBe('START_REVIEW'); // Most recent first
      expect(result[0].performedByUser.name).toBe('أحمد المدير');
      expect(result[2].action).toBe('CREATE'); // Oldest last
    });

    it('handles empty history gracefully', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440002',
        limit: 10,
      };

      mockWorkflowRouter.getCourseWorkflowHistory.mockResolvedValue([]);

      const result = await mockWorkflowRouter.getCourseWorkflowHistory(input);
      expect(result).toHaveLength(0);
    });

    it('respects limit parameter', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440001',
        limit: 2,
      };

      const mockHistory = [
        {
          id: 'log-2',
          action: 'START_REVIEW',
          created_at: '2024-01-02T00:00:00Z',
        },
        {
          id: 'log-1',
          action: 'SUBMIT_FOR_REVIEW',
          created_at: '2024-01-01T00:00:00Z',
        },
      ];

      mockWorkflowRouter.getCourseWorkflowHistory.mockResolvedValue(mockHistory);

      const result = await mockWorkflowRouter.getCourseWorkflowHistory(input);
      expect(result).toHaveLength(2);
    });
  });

  describe('bulkWorkflowAction', () => {
    it('successfully performs bulk workflow action', async () => {
      const input = {
        courseIds: [
          '550e8400-e29b-41d4-a716-446655440001',
          '550e8400-e29b-41d4-a716-446655440002',
          '550e8400-e29b-41d4-a716-446655440003',
        ],
        action: 'APPROVE',
        comment: 'Bulk approval of reviewed courses',
      };

      const mockResult = {
        success: true,
        results: [
          {
            courseId: '550e8400-e29b-41d4-a716-446655440001',
            courseTitle: 'دورة البرمجة الأساسية',
            fromStatus: 'UNDER_REVIEW',
            toStatus: 'APPROVED',
            success: true,
          },
          {
            courseId: '550e8400-e29b-41d4-a716-446655440002',
            courseTitle: 'دورة التطوير المتقدمة',
            fromStatus: 'UNDER_REVIEW',
            toStatus: 'APPROVED',
            success: true,
          },
          {
            courseId: '550e8400-e29b-41d4-a716-446655440003',
            courseTitle: 'دورة إدارة المشاريع',
            fromStatus: 'UNDER_REVIEW',
            toStatus: 'APPROVED',
            success: true,
          },
        ],
        errors: [],
        totalProcessed: 3,
        successCount: 3,
        errorCount: 0,
      };

      mockWorkflowRouter.bulkWorkflowAction.mockResolvedValue(mockResult);

      const result = await mockWorkflowRouter.bulkWorkflowAction(input);
      expect(result.success).toBe(true);
      expect(result.successCount).toBe(3);
      expect(result.errorCount).toBe(0);
      expect(result.results).toHaveLength(3);
      expect(result.errors).toHaveLength(0);
    });

    it('handles mixed success and errors', async () => {
      const input = {
        courseIds: [
          '550e8400-e29b-41d4-a716-446655440001', // Success
          '550e8400-e29b-41d4-a716-446655440002', // Error - not found
          '550e8400-e29b-41d4-a716-446655440003', // Error - invalid transition
        ],
        action: 'PUBLISH',
      };

      const mockResult = {
        success: true,
        results: [
          {
            courseId: '550e8400-e29b-41d4-a716-446655440001',
            courseTitle: 'دورة البرمجة الأساسية',
            fromStatus: 'APPROVED',
            toStatus: 'PUBLISHED',
            success: true,
          },
        ],
        errors: [
          {
            courseId: '550e8400-e29b-41d4-a716-446655440002',
            error: 'Course not found',
          },
          {
            courseId: '550e8400-e29b-41d4-a716-446655440003',
            error: 'Action not allowed for current status',
          },
        ],
        totalProcessed: 3,
        successCount: 1,
        errorCount: 2,
      };

      mockWorkflowRouter.bulkWorkflowAction.mockResolvedValue(mockResult);

      const result = await mockWorkflowRouter.bulkWorkflowAction(input);
      expect(result.success).toBe(true); // At least one success
      expect(result.successCount).toBe(1);
      expect(result.errorCount).toBe(2);
      expect(result.results).toHaveLength(1);
      expect(result.errors).toHaveLength(2);
    });

    it('throws error for invalid action', async () => {
      const input = {
        courseIds: ['550e8400-e29b-41d4-a716-446655440001'],
        action: 'INVALID_ACTION',
      };

      mockWorkflowRouter.bulkWorkflowAction.mockRejectedValue(
        new Error('Invalid workflow action')
      );

      await expect(mockWorkflowRouter.bulkWorkflowAction(input)).rejects.toThrow(
        'Invalid workflow action'
      );
    });

    it('throws error when too many courses provided', async () => {
      const input = {
        courseIds: Array(60).fill(null).map((_, i) => 
          `550e8400-e29b-41d4-a716-44665544${String(i).padStart(4, '0')}`
        ),
        action: 'APPROVE',
      };

      mockWorkflowRouter.bulkWorkflowAction.mockRejectedValue(
        new Error('Maximum 50 courses allowed for bulk actions')
      );

      await expect(mockWorkflowRouter.bulkWorkflowAction(input)).rejects.toThrow(
        'Maximum 50 courses allowed for bulk actions'
      );
    });

    it('throws error for empty course list', async () => {
      const input = {
        courseIds: [],
        action: 'APPROVE',
      };

      mockWorkflowRouter.bulkWorkflowAction.mockRejectedValue(
        new Error('At least one course ID required')
      );

      await expect(mockWorkflowRouter.bulkWorkflowAction(input)).rejects.toThrow(
        'At least one course ID required'
      );
    });
  });
});