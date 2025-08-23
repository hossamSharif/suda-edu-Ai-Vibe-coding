/**
 * Supabase Realtime Integration
 * 
 * This module provides real-time subscriptions for:
 * - Examination status updates
 * - Auto-save functionality during exams
 * - Admin evaluation queue updates
 * - User notifications
 */

import { createClient } from '@supabase/supabase-js';
import type { 
  ExaminationSubmission, 
  Answer, 
  User, 
  Certificate,
  Subscription as SubscriptionType 
} from '@prisma/client';

// Create Supabase client for realtime
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const realtimeClient = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Real-time subscription types
export type RealtimeSubscription = ReturnType<typeof realtimeClient.channel>;

// Event types for type safety
export interface ExaminationStatusUpdate {
  id: string;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
  evaluatedBy?: string;
  evaluatedAt?: string;
  totalPoints?: number;
  obtainedPoints?: number;
  percentage?: number;
  passed?: boolean;
  updatedAt: string;
}

export interface AnswerAutoSave {
  id: string;
  submissionId: string;
  questionId: string;
  answerText?: string;
  selectedOptions?: any;
  isDraft: boolean;
  lastAutoSaveAt: string;
  updatedAt: string;
}

export interface EvaluationQueueUpdate {
  submissionId: string;
  status: 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
  evaluatedBy?: string;
  evaluationPriority: number;
  userId: string;
  examinationId: string;
  updatedAt: string;
}

export interface UserNotification {
  id: string;
  userId: string;
  type: 'EXAM_SUBMITTED' | 'EVALUATION_STARTED' | 'EVALUATION_COMPLETE' | 'CERTIFICATE_ISSUED' | 'SUBSCRIPTION_APPROVED';
  title: string;
  message: string;
  data?: any;
  isRead: boolean;
  createdAt: string;
}

/**
 * Subscribe to examination submission status updates
 * Used by students to see real-time updates on their exam evaluation
 */
export function subscribeToExaminationStatus(
  submissionId: string,
  userId: string,
  onUpdate: (update: ExaminationStatusUpdate) => void,
  onError?: (error: any) => void
): RealtimeSubscription {
  const channel = realtimeClient
    .channel(`examination_status:${submissionId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'examination_submissions',
        filter: `id=eq.${submissionId}`,
      },
      (payload) => {
        // Type-safe payload handling
        const update = payload.new as ExaminationStatusUpdate;
        
        // Only send updates to the submission owner
        if (update && payload.old && (payload.old as any).user_id === userId) {
          onUpdate({
            id: update.id,
            status: update.status,
            evaluatedBy: update.evaluatedBy,
            evaluatedAt: update.evaluatedAt,
            totalPoints: update.totalPoints,
            obtainedPoints: update.obtainedPoints,
            percentage: update.percentage,
            passed: update.passed,
            updatedAt: update.updatedAt,
          });
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.log(`✅ Subscribed to examination status updates for submission ${submissionId}`);
      } else if (status === 'CHANNEL_ERROR' && onError) {
        console.error(`❌ Error subscribing to examination status: ${status}`);
        onError(status);
      }
    });

  return channel;
}

/**
 * Subscribe to auto-save updates during examination
 * Provides real-time feedback on answer saving status
 */
export function subscribeToAnswerAutoSave(
  submissionId: string,
  userId: string,
  onSave: (answer: AnswerAutoSave) => void,
  onError?: (error: any) => void
): RealtimeSubscription {
  const channel = realtimeClient
    .channel(`auto_save:${submissionId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'answers',
        filter: `submission_id=eq.${submissionId}`,
      },
      (payload) => {
        const answer = payload.new as AnswerAutoSave;
        
        if (answer) {
          onSave({
            id: answer.id,
            submissionId: answer.submissionId,
            questionId: answer.questionId,
            answerText: answer.answerText,
            selectedOptions: answer.selectedOptions,
            isDraft: answer.isDraft,
            lastAutoSaveAt: answer.lastAutoSaveAt,
            updatedAt: answer.updatedAt,
          });
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.log(`✅ Subscribed to auto-save updates for submission ${submissionId}`);
      } else if (status === 'CHANNEL_ERROR' && onError) {
        console.error(`❌ Error subscribing to auto-save: ${status}`);
        onError(status);
      }
    });

  return channel;
}

/**
 * Subscribe to evaluation queue updates (Admin only)
 * Real-time updates when new submissions need evaluation
 */
export function subscribeToEvaluationQueue(
  onQueueUpdate: (update: EvaluationQueueUpdate) => void,
  onError?: (error: any) => void
): RealtimeSubscription {
  const channel = realtimeClient
    .channel('evaluation_queue')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'examination_submissions',
        filter: 'status=in.(SUBMITTED,UNDER_EVALUATION)',
      },
      (payload) => {
        const submission = payload.new as any;
        
        if (submission) {
          onQueueUpdate({
            submissionId: submission.id,
            status: submission.status,
            evaluatedBy: submission.evaluated_by,
            evaluationPriority: submission.evaluation_priority || 0,
            userId: submission.user_id,
            examinationId: submission.examination_id,
            updatedAt: submission.updated_at,
          });
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.log('✅ Subscribed to evaluation queue updates');
      } else if (status === 'CHANNEL_ERROR' && onError) {
        console.error(`❌ Error subscribing to evaluation queue: ${status}`);
        onError(status);
      }
    });

  return channel;
}

/**
 * Subscribe to user notifications
 * Real-time notifications for exam updates, certificates, etc.
 */
export function subscribeToUserNotifications(
  userId: string,
  onNotification: (notification: UserNotification) => void,
  onError?: (error: any) => void
): RealtimeSubscription {
  const channel = realtimeClient
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const notification = payload.new as any;
        
        if (notification) {
          onNotification({
            id: notification.id,
            userId: notification.user_id,
            type: notification.type,
            title: notification.title,
            message: notification.message,
            data: notification.data,
            isRead: notification.is_read,
            createdAt: notification.created_at,
          });
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.log(`✅ Subscribed to notifications for user ${userId}`);
      } else if (status === 'CHANNEL_ERROR' && onError) {
        console.error(`❌ Error subscribing to notifications: ${status}`);
        onError(status);
      }
    });

  return channel;
}

/**
 * Auto-save functionality for examination answers
 * Automatically saves user answers every few seconds
 */
export class ExamAutoSave {
  private interval: NodeJS.Timeout | null = null;
  private pendingSaves: Map<string, any> = new Map();
  private subscription: RealtimeSubscription | null = null;

  constructor(
    private submissionId: string,
    private userId: string,
    private saveInterval: number = 5000 // 5 seconds
  ) {}

  /**
   * Start auto-save with real-time feedback
   */
  start(
    onSave: (questionId: string, success: boolean, error?: string) => void,
    onRealtimeUpdate?: (answer: AnswerAutoSave) => void
  ) {
    // Subscribe to real-time updates
    if (onRealtimeUpdate) {
      this.subscription = subscribeToAnswerAutoSave(
        this.submissionId,
        this.userId,
        onRealtimeUpdate
      );
    }

    // Start auto-save interval
    this.interval = setInterval(async () => {
      if (this.pendingSaves.size > 0) {
        for (const [questionId, answerData] of this.pendingSaves) {
          try {
            const response = await fetch('/api/trpc/examination.saveAnswer', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
              },
              body: JSON.stringify({
                submissionId: this.submissionId,
                questionId,
                ...answerData,
              }),
            });

            if (response.ok) {
              this.pendingSaves.delete(questionId);
              onSave(questionId, true);
            } else {
              const error = await response.text();
              onSave(questionId, false, error);
            }
          } catch (error) {
            onSave(questionId, false, (error as Error).message);
          }
        }
      }
    }, this.saveInterval);
  }

  /**
   * Queue an answer for auto-save
   */
  queueSave(questionId: string, answerData: { answerText?: string; selectedOptions?: any }) {
    this.pendingSaves.set(questionId, {
      ...answerData,
      isDraft: true,
      lastAutoSaveAt: new Date().toISOString(),
    });
  }

  /**
   * Stop auto-save and clean up
   */
  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }

    if (this.subscription) {
      this.subscription.unsubscribe();
      this.subscription = null;
    }

    this.pendingSaves.clear();
  }

  /**
   * Force save all pending answers
   */
  async forceSave(): Promise<{ success: boolean; errors: string[] }> {
    const errors: string[] = [];
    
    for (const [questionId, answerData] of this.pendingSaves) {
      try {
        const response = await fetch('/api/trpc/examination.saveAnswer', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          },
          body: JSON.stringify({
            submissionId: this.submissionId,
            questionId,
            ...answerData,
          }),
        });

        if (response.ok) {
          this.pendingSaves.delete(questionId);
        } else {
          const error = await response.text();
          errors.push(`Question ${questionId}: ${error}`);
        }
      } catch (error) {
        errors.push(`Question ${questionId}: ${(error as Error).message}`);
      }
    }

    return {
      success: errors.length === 0,
      errors,
    };
  }
}

/**
 * Utility function to unsubscribe from all realtime channels
 */
export function unsubscribeAll() {
  realtimeClient.removeAllChannels();
  console.log('✅ Unsubscribed from all realtime channels');
}

/**
 * Subscribe to subscription status updates
 * Used by students to see real-time updates on their subscription approval
 */
export function subscribeToSubscriptionStatus(
  subscriptionId: string,
  userId: string,
  onUpdate: (update: SubscriptionType) => void,
  onError?: (error: any) => void
): RealtimeSubscription {
  const channel = realtimeClient
    .channel(`subscription_status:${subscriptionId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'subscriptions',
        filter: `id=eq.${subscriptionId}`,
      },
      (payload) => {
        // Type-safe payload handling
        const update = payload.new as any;
        
        // Only send updates to the subscription owner
        if (update && payload.old && (payload.old as any).user_id === userId) {
          onUpdate(update);
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.log(`✅ Subscribed to subscription status updates for ${subscriptionId}`);
      } else if (status === 'CHANNEL_ERROR' && onError) {
        console.error(`❌ Error subscribing to subscription status: ${status}`);
        onError(status);
      }
    });

  return channel;
}

/**
 * Helper to get realtime connection status
 */
export function getRealtimeStatus() {
  return realtimeClient.getChannels().map(channel => ({
    topic: channel.topic,
    state: channel.state,
  }));
}