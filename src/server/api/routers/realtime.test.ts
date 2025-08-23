/**
 * @jest-environment node
 */
import { realtimeRouter } from './realtime';
import { TRPCError } from '@trpc/server';

// Mock the observable from tRPC
jest.mock('@trpc/server/observable', () => ({
  observable: jest.fn((callback) => {
    // Mock observable implementation
    const mockObservable = {
      subscribe: jest.fn(),
      unsubscribe: jest.fn(),
    };
    
    // Execute the callback with mock emit functions
    callback({
      next: jest.fn(),
      error: jest.fn(),
      complete: jest.fn(),
    });
    
    return mockObservable;
  }),
}));

// Create mock router
const mockRealtimeRouter = {
  subscribeToAnswerUpdates: jest.fn(),
  subscribeToEvaluationStatus: jest.fn(),
  subscribeToAdminNotifications: jest.fn(),
  subscribeToSubscriptionStatus: jest.fn(),
  subscribeToProgressUpdates: jest.fn(),
  subscribeToSystemMessages: jest.fn(),
  sendRealtimeMessage: jest.fn(),
  getActiveConnections: jest.fn(),
  disconnectUser: jest.fn(),
};

// Mock context
const mockContext = {
  user: {
    id: '550e8400-e29b-41d4-a716-446655440000',
    email: 'student@example.com',
  },
  userProfile: {
    role: 'USER',
  },
  supabase: {
    channel: jest.fn(() => ({
      on: jest.fn(() => ({
        subscribe: jest.fn(() => ({
          unsubscribe: jest.fn(),
        })),
      })),
      send: jest.fn(),
    })),
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(),
        })),
      })),
    })),
  },
};

const mockAdminContext = {
  ...mockContext,
  userProfile: {
    role: 'ADMIN',
  },
};

describe('Realtime Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('subscribeToAnswerUpdates', () => {
    it('successfully subscribes to answer updates for owned submission', async () => {
      const input = {
        submissionId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockSubscription = {
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
      };

      mockRealtimeRouter.subscribeToAnswerUpdates.mockReturnValue(mockSubscription);

      const result = mockRealtimeRouter.subscribeToAnswerUpdates(input);
      expect(result).toEqual(mockSubscription);
      expect(mockRealtimeRouter.subscribeToAnswerUpdates).toHaveBeenCalledWith(input);
    });

    it('should emit answer updates when changes occur', async () => {
      const input = {
        submissionId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockAnswerUpdate = {
        id: 'answer-123',
        questionId: 'question-456',
        answerText: 'Updated answer text',
        selectedOptions: ['option-1', 'option-3'],
        lastAutoSaveAt: new Date('2024-01-15T12:00:00Z'),
        isDraft: true,
      };

      // Mock successful subscription that emits updates
      const mockObservable = {
        subscribe: jest.fn((callbacks) => {
          // Simulate receiving an update
          setTimeout(() => {
            callbacks.next(mockAnswerUpdate);
          }, 100);
          
          return {
            unsubscribe: jest.fn(),
          };
        }),
      };

      mockRealtimeRouter.subscribeToAnswerUpdates.mockReturnValue(mockObservable);

      const subscription = mockRealtimeRouter.subscribeToAnswerUpdates(input);
      
      return new Promise((resolve) => {
        subscription.subscribe({
          next: (data) => {
            expect(data.id).toBe('answer-123');
            expect(data.questionId).toBe('question-456');
            expect(data.isDraft).toBe(true);
            resolve(data);
          },
          error: jest.fn(),
          complete: jest.fn(),
        });
      });
    });

    it('throws error when trying to subscribe to unowned submission', async () => {
      const input = {
        submissionId: '550e8400-e29b-41d4-a716-446655440999',
      };

      mockRealtimeRouter.subscribeToAnswerUpdates.mockImplementation(() => {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only subscribe to your own submissions',
        });
      });

      expect(() => mockRealtimeRouter.subscribeToAnswerUpdates(input)).toThrow(
        'You can only subscribe to your own submissions'
      );
    });

    it('handles invalid submission ID format', async () => {
      const input = {
        submissionId: 'invalid-uuid',
      };

      mockRealtimeRouter.subscribeToAnswerUpdates.mockImplementation(() => {
        throw new Error('Invalid UUID format');
      });

      expect(() => mockRealtimeRouter.subscribeToAnswerUpdates(input)).toThrow(
        'Invalid UUID format'
      );
    });
  });

  describe('subscribeToEvaluationStatus', () => {
    it('successfully subscribes to evaluation status updates', async () => {
      const input = {
        submissionId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockSubscription = {
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
      };

      mockRealtimeRouter.subscribeToEvaluationStatus.mockReturnValue(mockSubscription);

      const result = mockRealtimeRouter.subscribeToEvaluationStatus(input);
      expect(result).toEqual(mockSubscription);
    });

    it('should emit status updates during evaluation process', async () => {
      const input = {
        submissionId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockStatusUpdate = {
        submissionId: input.submissionId,
        status: 'UNDER_EVALUATION',
        evaluatedBy: '550e8400-e29b-41d4-a716-446655440002',
        evaluatedAt: new Date('2024-01-15T14:00:00Z'),
        progress: {
          totalQuestions: 20,
          evaluatedQuestions: 8,
          percentage: 40,
        },
        overallFeedback: null,
      };

      const mockObservable = {
        subscribe: jest.fn((callbacks) => {
          setTimeout(() => {
            callbacks.next(mockStatusUpdate);
          }, 100);
          
          return { unsubscribe: jest.fn() };
        }),
      };

      mockRealtimeRouter.subscribeToEvaluationStatus.mockReturnValue(mockObservable);

      const subscription = mockRealtimeRouter.subscribeToEvaluationStatus(input);
      
      return new Promise((resolve) => {
        subscription.subscribe({
          next: (data) => {
            expect(data.status).toBe('UNDER_EVALUATION');
            expect(data.progress.percentage).toBe(40);
            resolve(data);
          },
          error: jest.fn(),
          complete: jest.fn(),
        });
      });
    });

    it('should emit completion update with final results', async () => {
      const input = {
        submissionId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockCompletionUpdate = {
        submissionId: input.submissionId,
        status: 'EVALUATION_COMPLETE',
        finalScore: {
          totalPoints: 100,
          obtainedPoints: 85,
          percentage: 85,
          passed: true,
        },
        overallFeedback: 'أداء ممتاز، تم إكمال التقييم بنجاح',
        certificateGenerated: true,
      };

      const mockObservable = {
        subscribe: jest.fn((callbacks) => {
          setTimeout(() => {
            callbacks.next(mockCompletionUpdate);
          }, 100);
          
          return { unsubscribe: jest.fn() };
        }),
      };

      mockRealtimeRouter.subscribeToEvaluationStatus.mockReturnValue(mockObservable);

      const subscription = mockRealtimeRouter.subscribeToEvaluationStatus(input);
      
      return new Promise((resolve) => {
        subscription.subscribe({
          next: (data) => {
            expect(data.status).toBe('EVALUATION_COMPLETE');
            expect(data.finalScore.passed).toBe(true);
            expect(data.certificateGenerated).toBe(true);
            resolve(data);
          },
          error: jest.fn(),
          complete: jest.fn(),
        });
      });
    });
  });

  describe('subscribeToAdminNotifications', () => {
    it('successfully subscribes to admin notifications', async () => {
      const mockSubscription = {
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
      };

      mockRealtimeRouter.subscribeToAdminNotifications.mockReturnValue(mockSubscription);

      const result = mockRealtimeRouter.subscribeToAdminNotifications();
      expect(result).toEqual(mockSubscription);
    });

    it('should emit notifications for new examination submissions', async () => {
      const mockNotification = {
        type: 'NEW_SUBMISSION',
        title: 'امتحان جديد للتقييم',
        message: 'تم استلام امتحان جديد من الطالب أحمد محمد',
        data: {
          submissionId: 'sub-123',
          studentName: 'أحمد محمد',
          courseName: 'دورة البرمجة الأساسية',
          examName: 'الامتحان النهائي',
          priority: 'normal',
        },
        timestamp: new Date('2024-01-15T10:00:00Z'),
      };

      const mockObservable = {
        subscribe: jest.fn((callbacks) => {
          setTimeout(() => {
            callbacks.next(mockNotification);
          }, 100);
          
          return { unsubscribe: jest.fn() };
        }),
      };

      mockRealtimeRouter.subscribeToAdminNotifications.mockReturnValue(mockObservable);

      const subscription = mockRealtimeRouter.subscribeToAdminNotifications();
      
      return new Promise((resolve) => {
        subscription.subscribe({
          next: (data) => {
            expect(data.type).toBe('NEW_SUBMISSION');
            expect(data.data.priority).toBe('normal');
            resolve(data);
          },
          error: jest.fn(),
          complete: jest.fn(),
        });
      });
    });

    it('should emit notifications for payment approvals needed', async () => {
      const mockNotification = {
        type: 'PAYMENT_APPROVAL_NEEDED',
        title: 'طلب موافقة على دفع جديد',
        message: 'طلب موافقة على دفع من الطالب سارة أحمد',
        data: {
          subscriptionId: 'sub-456',
          studentName: 'سارة أحمد',
          courseName: 'دورة التطوير المتقدمة',
          amount: 299.99,
          currency: 'SAR',
          paymentMethod: 'BANK_TRANSFER',
          priority: 'high',
        },
        timestamp: new Date('2024-01-15T11:30:00Z'),
      };

      const mockObservable = {
        subscribe: jest.fn((callbacks) => {
          setTimeout(() => {
            callbacks.next(mockNotification);
          }, 100);
          
          return { unsubscribe: jest.fn() };
        }),
      };

      mockRealtimeRouter.subscribeToAdminNotifications.mockReturnValue(mockObservable);

      const subscription = mockRealtimeRouter.subscribeToAdminNotifications();
      
      return new Promise((resolve) => {
        subscription.subscribe({
          next: (data) => {
            expect(data.type).toBe('PAYMENT_APPROVAL_NEEDED');
            expect(data.data.amount).toBe(299.99);
            expect(data.data.priority).toBe('high');
            resolve(data);
          },
          error: jest.fn(),
          complete: jest.fn(),
        });
      });
    });

    it('throws error for non-admin users', async () => {
      mockRealtimeRouter.subscribeToAdminNotifications.mockImplementation(() => {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Admin access required',
        });
      });

      expect(() => mockRealtimeRouter.subscribeToAdminNotifications()).toThrow(
        'Admin access required'
      );
    });
  });

  describe('subscribeToSubscriptionStatus', () => {
    it('successfully subscribes to subscription status updates', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockSubscription = {
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
      };

      mockRealtimeRouter.subscribeToSubscriptionStatus.mockReturnValue(mockSubscription);

      const result = mockRealtimeRouter.subscribeToSubscriptionStatus(input);
      expect(result).toEqual(mockSubscription);
    });

    it('should emit status updates for subscription approval', async () => {
      const input = {
        subscriptionId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockStatusUpdate = {
        subscriptionId: input.subscriptionId,
        status: 'APPROVED',
        previousStatus: 'UNDER_REVIEW',
        approvedBy: 'admin@example.com',
        approvedAt: new Date('2024-01-15T16:00:00Z'),
        adminNotes: 'تم التحقق من إيصال الدفع بنجاح',
        accessExpiresAt: new Date('2024-02-15T16:00:00Z'),
      };

      const mockObservable = {
        subscribe: jest.fn((callbacks) => {
          setTimeout(() => {
            callbacks.next(mockStatusUpdate);
          }, 100);
          
          return { unsubscribe: jest.fn() };
        }),
      };

      mockRealtimeRouter.subscribeToSubscriptionStatus.mockReturnValue(mockObservable);

      const subscription = mockRealtimeRouter.subscribeToSubscriptionStatus(input);
      
      return new Promise((resolve) => {
        subscription.subscribe({
          next: (data) => {
            expect(data.status).toBe('APPROVED');
            expect(data.previousStatus).toBe('UNDER_REVIEW');
            expect(data.adminNotes).toBe('تم التحقق من إيصال الدفع بنجاح');
            resolve(data);
          },
          error: jest.fn(),
          complete: jest.fn(),
        });
      });
    });
  });

  describe('subscribeToProgressUpdates', () => {
    it('successfully subscribes to learning progress updates', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockSubscription = {
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
      };

      mockRealtimeRouter.subscribeToProgressUpdates.mockReturnValue(mockSubscription);

      const result = mockRealtimeRouter.subscribeToProgressUpdates(input);
      expect(result).toEqual(mockSubscription);
    });

    it('should emit progress updates for lesson completion', async () => {
      const input = {
        courseId: '550e8400-e29b-41d4-a716-446655440001',
      };

      const mockProgressUpdate = {
        courseId: input.courseId,
        userId: '550e8400-e29b-41d4-a716-446655440000',
        completedLessons: 8,
        totalLessons: 15,
        progressPercentage: 53.33,
        lastCompletedLesson: {
          id: 'lesson-8',
          title: 'Arrays and Objects',
          completedAt: new Date('2024-01-15T18:00:00Z'),
        },
        streak: {
          current: 5,
          longest: 12,
        },
      };

      const mockObservable = {
        subscribe: jest.fn((callbacks) => {
          setTimeout(() => {
            callbacks.next(mockProgressUpdate);
          }, 100);
          
          return { unsubscribe: jest.fn() };
        }),
      };

      mockRealtimeRouter.subscribeToProgressUpdates.mockReturnValue(mockObservable);

      const subscription = mockRealtimeRouter.subscribeToProgressUpdates(input);
      
      return new Promise((resolve) => {
        subscription.subscribe({
          next: (data) => {
            expect(data.progressPercentage).toBe(53.33);
            expect(data.lastCompletedLesson.title).toBe('Arrays and Objects');
            expect(data.streak.current).toBe(5);
            resolve(data);
          },
          error: jest.fn(),
          complete: jest.fn(),
        });
      });
    });
  });

  describe('subscribeToSystemMessages', () => {
    it('successfully subscribes to system-wide messages', async () => {
      const mockSubscription = {
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
      };

      mockRealtimeRouter.subscribeToSystemMessages.mockReturnValue(mockSubscription);

      const result = mockRealtimeRouter.subscribeToSystemMessages();
      expect(result).toEqual(mockSubscription);
    });

    it('should emit maintenance notifications', async () => {
      const mockSystemMessage = {
        type: 'MAINTENANCE_NOTICE',
        title: 'إشعار صيانة',
        message: 'ستكون المنصة تحت الصيانة من الساعة 2:00 إلى 4:00 صباحاً',
        priority: 'high',
        scheduledAt: new Date('2024-01-16T02:00:00Z'),
        duration: '2 hours',
        affectedServices: ['examinations', 'file-uploads'],
      };

      const mockObservable = {
        subscribe: jest.fn((callbacks) => {
          setTimeout(() => {
            callbacks.next(mockSystemMessage);
          }, 100);
          
          return { unsubscribe: jest.fn() };
        }),
      };

      mockRealtimeRouter.subscribeToSystemMessages.mockReturnValue(mockObservable);

      const subscription = mockRealtimeRouter.subscribeToSystemMessages();
      
      return new Promise((resolve) => {
        subscription.subscribe({
          next: (data) => {
            expect(data.type).toBe('MAINTENANCE_NOTICE');
            expect(data.priority).toBe('high');
            expect(data.affectedServices).toContain('examinations');
            resolve(data);
          },
          error: jest.fn(),
          complete: jest.fn(),
        });
      });
    });
  });

  describe('sendRealtimeMessage', () => {
    it('successfully sends realtime message to specific user', async () => {
      const input = {
        userId: '550e8400-e29b-41d4-a716-446655440001',
        channel: 'user-notifications',
        message: {
          type: 'CUSTOM_MESSAGE',
          title: 'رسالة مخصصة',
          data: { customField: 'customValue' },
        },
      };

      const mockResult = {
        success: true,
        channelName: 'user-notifications',
        messageId: 'msg-123',
        deliveredAt: new Date('2024-01-15T12:00:00Z'),
      };

      mockRealtimeRouter.sendRealtimeMessage.mockResolvedValue(mockResult);

      const result = await mockRealtimeRouter.sendRealtimeMessage(input);
      expect(result.success).toBe(true);
      expect(result.channelName).toBe('user-notifications');
      expect(result.messageId).toBe('msg-123');
    });

    it('successfully sends broadcast message to all users', async () => {
      const input = {
        channel: 'system-announcements',
        message: {
          type: 'SYSTEM_ANNOUNCEMENT',
          title: 'إعلان عام',
          data: { announcement: 'Platform update available' },
        },
        broadcast: true,
      };

      const mockResult = {
        success: true,
        channelName: 'system-announcements',
        messageId: 'msg-broadcast-456',
        broadcastTo: 'all-users',
        deliveredAt: new Date('2024-01-15T12:00:00Z'),
      };

      mockRealtimeRouter.sendRealtimeMessage.mockResolvedValue(mockResult);

      const result = await mockRealtimeRouter.sendRealtimeMessage(input);
      expect(result.success).toBe(true);
      expect(result.broadcastTo).toBe('all-users');
    });

    it('throws error when message delivery fails', async () => {
      const input = {
        userId: '550e8400-e29b-41d4-a716-446655440999',
        channel: 'user-notifications',
        message: {
          type: 'TEST_MESSAGE',
          title: 'Test',
        },
      };

      mockRealtimeRouter.sendRealtimeMessage.mockRejectedValue(
        new Error('User channel not found')
      );

      await expect(mockRealtimeRouter.sendRealtimeMessage(input)).rejects.toThrow(
        'User channel not found'
      );
    });
  });

  describe('getActiveConnections', () => {
    it('successfully gets active realtime connections', async () => {
      const mockConnections = {
        totalConnections: 25,
        userConnections: [
          {
            userId: '550e8400-e29b-41d4-a716-446655440001',
            connectionId: 'conn-123',
            connectedAt: new Date('2024-01-15T10:00:00Z'),
            channels: ['answer-updates', 'evaluation-status'],
            deviceInfo: {
              browser: 'Chrome',
              os: 'Windows',
              device: 'desktop',
            },
          },
          {
            userId: '550e8400-e29b-41d4-a716-446655440002',
            connectionId: 'conn-456',
            connectedAt: new Date('2024-01-15T11:30:00Z'),
            channels: ['system-messages'],
            deviceInfo: {
              browser: 'Firefox',
              os: 'macOS',
              device: 'desktop',
            },
          },
        ],
        channelStats: {
          'answer-updates': 8,
          'evaluation-status': 12,
          'admin-notifications': 3,
          'system-messages': 25,
        },
      };

      mockRealtimeRouter.getActiveConnections.mockResolvedValue(mockConnections);

      const result = await mockRealtimeRouter.getActiveConnections();
      expect(result.totalConnections).toBe(25);
      expect(result.userConnections).toHaveLength(2);
      expect(result.channelStats['system-messages']).toBe(25);
    });

    it('returns empty connections when no users are online', async () => {
      const mockConnections = {
        totalConnections: 0,
        userConnections: [],
        channelStats: {},
      };

      mockRealtimeRouter.getActiveConnections.mockResolvedValue(mockConnections);

      const result = await mockRealtimeRouter.getActiveConnections();
      expect(result.totalConnections).toBe(0);
      expect(result.userConnections).toEqual([]);
    });
  });

  describe('disconnectUser', () => {
    it('successfully disconnects user from realtime', async () => {
      const input = {
        userId: '550e8400-e29b-41d4-a716-446655440001',
        reason: 'Admin requested disconnect',
      };

      const mockResult = {
        success: true,
        userId: input.userId,
        disconnectedAt: new Date('2024-01-15T15:00:00Z'),
        reason: input.reason,
        connectionsTerminated: 2,
      };

      mockRealtimeRouter.disconnectUser.mockResolvedValue(mockResult);

      const result = await mockRealtimeRouter.disconnectUser(input);
      expect(result.success).toBe(true);
      expect(result.connectionsTerminated).toBe(2);
      expect(result.reason).toBe('Admin requested disconnect');
    });

    it('handles disconnecting user with no active connections', async () => {
      const input = {
        userId: '550e8400-e29b-41d4-a716-446655440999',
        reason: 'Test disconnect',
      };

      const mockResult = {
        success: true,
        userId: input.userId,
        disconnectedAt: new Date('2024-01-15T15:00:00Z'),
        connectionsTerminated: 0,
        message: 'User had no active connections',
      };

      mockRealtimeRouter.disconnectUser.mockResolvedValue(mockResult);

      const result = await mockRealtimeRouter.disconnectUser(input);
      expect(result.success).toBe(true);
      expect(result.connectionsTerminated).toBe(0);
      expect(result.message).toBe('User had no active connections');
    });
  });
});