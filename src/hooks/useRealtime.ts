/**
 * React hooks for Supabase Realtime subscriptions
 * 
 * Provides easy-to-use hooks for real-time functionality:
 * - useExaminationStatus: Track exam evaluation progress
 * - useAutoSave: Auto-save exam answers with real-time feedback
 * - useEvaluationQueue: Admin queue monitoring
 * - useNotifications: Real-time user notifications
 */

import { useEffect, useState, useRef, useCallback } from 'react';
import {
  subscribeToExaminationStatus,
  subscribeToAnswerAutoSave,
  subscribeToEvaluationQueue,
  subscribeToUserNotifications,
  subscribeToSubscriptionStatus,
  ExamAutoSave,
  type ExaminationStatusUpdate,
  type AnswerAutoSave,
  type EvaluationQueueUpdate,
  type UserNotification,
  type RealtimeSubscription,
} from '@/lib/realtime';
import type { Subscription } from '@prisma/client';

/**
 * Hook to track examination submission status in real-time
 * Perfect for showing students live updates on their exam evaluation
 */
export function useExaminationStatus(submissionId: string, userId: string) {
  const [status, setStatus] = useState<ExaminationStatusUpdate | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const subscriptionRef = useRef<RealtimeSubscription | null>(null);

  useEffect(() => {
    if (!submissionId || !userId) return;

    console.log(`🔄 Setting up examination status subscription for ${submissionId}`);
    
    const subscription = subscribeToExaminationStatus(
      submissionId,
      userId,
      (update) => {
        console.log('📨 Received examination status update:', update);
        setStatus(update);
        setError(null);
      },
      (error) => {
        console.error('❌ Examination status subscription error:', error);
        setError('Failed to connect to real-time updates');
        setIsConnected(false);
      }
    );

    // Track connection status
    subscription.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setIsConnected(true);
        setError(null);
      } else if (status === 'CHANNEL_ERROR') {
        setIsConnected(false);
        setError('Connection failed');
      }
    });

    subscriptionRef.current = subscription;

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
      setIsConnected(false);
    };
  }, [submissionId, userId]);

  return {
    status,
    isConnected,
    error,
  };
}

/**
 * Hook for auto-saving examination answers with real-time feedback
 * Handles automatic saving and provides status updates
 */
export function useAutoSave(submissionId: string, userId: string, options: {
  saveInterval?: number;
  enabled?: boolean;
} = {}) {
  const { saveInterval = 5000, enabled = true } = options;
  
  const [saveStatus, setSaveStatus] = useState<Record<string, {
    status: 'idle' | 'saving' | 'saved' | 'error';
    error?: string;
    lastSaved?: string;
  }>>({});
  
  const [isActive, setIsActive] = useState(false);
  const autoSaveRef = useRef<ExamAutoSave | null>(null);
  const [realtimeUpdates, setRealtimeUpdates] = useState<AnswerAutoSave[]>([]);

  const queueSave = useCallback((questionId: string, answerData: { answerText?: string; selectedOptions?: any }) => {
    if (!autoSaveRef.current || !enabled) return;

    // Update status to saving
    setSaveStatus(prev => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        status: 'saving',
      }
    }));

    // Queue the save
    autoSaveRef.current.queueSave(questionId, answerData);
  }, [enabled]);

  const forceSave = useCallback(async () => {
    if (!autoSaveRef.current) return { success: false, errors: [] };
    
    console.log('💾 Force saving all pending answers...');
    return await autoSaveRef.current.forceSave();
  }, []);

  useEffect(() => {
    if (!submissionId || !userId || !enabled) return;

    console.log(`🔄 Starting auto-save for submission ${submissionId}`);
    
    const autoSave = new ExamAutoSave(submissionId, userId, saveInterval);
    
    autoSave.start(
      (questionId, success, error) => {
        setSaveStatus(prev => ({
          ...prev,
          [questionId]: {
            status: success ? 'saved' : 'error',
            error: error,
            lastSaved: success ? new Date().toISOString() : prev[questionId]?.lastSaved,
          }
        }));
      },
      (answer) => {
        setRealtimeUpdates(prev => {
          const updated = prev.filter(a => a.id !== answer.id);
          return [...updated, answer];
        });
        
        // Update save status based on realtime feedback
        setSaveStatus(prev => ({
          ...prev,
          [answer.questionId]: {
            ...prev[answer.questionId],
            status: 'saved',
            lastSaved: answer.lastAutoSaveAt,
          }
        }));
      }
    );

    autoSaveRef.current = autoSave;
    setIsActive(true);

    return () => {
      console.log('🛑 Stopping auto-save');
      autoSave.stop();
      autoSaveRef.current = null;
      setIsActive(false);
    };
  }, [submissionId, userId, saveInterval, enabled]);

  return {
    queueSave,
    forceSave,
    saveStatus,
    isActive,
    realtimeUpdates,
  };
}

/**
 * Hook for admin evaluation queue monitoring
 * Provides real-time updates on submissions needing evaluation
 */
export function useEvaluationQueue() {
  const [queue, setQueue] = useState<EvaluationQueueUpdate[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const subscriptionRef = useRef<RealtimeSubscription | null>(null);

  useEffect(() => {
    console.log('🔄 Setting up evaluation queue subscription');
    
    const subscription = subscribeToEvaluationQueue(
      (update) => {
        console.log('📨 Received evaluation queue update:', update);
        
        setQueue(prev => {
          const filtered = prev.filter(item => item.submissionId !== update.submissionId);
          
          // Only add to queue if status is SUBMITTED or UNDER_EVALUATION
          if (update.status === 'SUBMITTED' || update.status === 'UNDER_EVALUATION') {
            return [...filtered, update].sort((a, b) => b.evaluationPriority - a.evaluationPriority);
          }
          
          return filtered;
        });
        
        setError(null);
      },
      (error) => {
        console.error('❌ Evaluation queue subscription error:', error);
        setError('Failed to connect to evaluation queue updates');
        setIsConnected(false);
      }
    );

    subscription.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setIsConnected(true);
        setError(null);
      } else if (status === 'CHANNEL_ERROR') {
        setIsConnected(false);
        setError('Connection failed');
      }
    });

    subscriptionRef.current = subscription;

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
      setIsConnected(false);
    };
  }, []);

  const removeFromQueue = useCallback((submissionId: string) => {
    setQueue(prev => prev.filter(item => item.submissionId !== submissionId));
  }, []);

  return {
    queue,
    isConnected,
    error,
    removeFromQueue,
    queueStats: {
      total: queue.length,
      submitted: queue.filter(item => item.status === 'SUBMITTED').length,
      underEvaluation: queue.filter(item => item.status === 'UNDER_EVALUATION').length,
    }
  };
}

/**
 * Hook for real-time user notifications
 * Handles notification display and management
 */
export function useNotifications(userId: string) {
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const subscriptionRef = useRef<RealtimeSubscription | null>(null);

  useEffect(() => {
    if (!userId) return;

    console.log(`🔄 Setting up notifications subscription for user ${userId}`);
    
    const subscription = subscribeToUserNotifications(
      userId,
      (notification) => {
        console.log('📨 Received notification:', notification);
        
        setNotifications(prev => {
          // Add new notification to the beginning
          const updated = [notification, ...prev];
          // Keep only latest 50 notifications
          return updated.slice(0, 50);
        });
        
        setError(null);
      },
      (error) => {
        console.error('❌ Notifications subscription error:', error);
        setError('Failed to connect to notification updates');
        setIsConnected(false);
      }
    );

    subscription.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setIsConnected(true);
        setError(null);
      } else if (status === 'CHANNEL_ERROR') {
        setIsConnected(false);
        setError('Connection failed');
      }
    });

    subscriptionRef.current = subscription;

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
      setIsConnected(false);
    };
  }, [userId]);

  const markAsRead = useCallback((notificationId: string) => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === notificationId
          ? { ...notification, isRead: true }
          : notification
      )
    );
  }, []);

  const removeNotification = useCallback((notificationId: string) => {
    setNotifications(prev =>
      prev.filter(notification => notification.id !== notificationId)
    );
  }, []);

  return {
    notifications,
    isConnected,
    error,
    markAsRead,
    removeNotification,
    unreadCount: notifications.filter(n => !n.isRead).length,
  };
}

/**
 * Hook to track subscription status in real-time
 * Perfect for showing students live updates on their subscription approval
 */
export function useSubscriptionStatus(subscriptionId: string, userId: string) {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const subscriptionRef = useRef<RealtimeSubscription | null>(null);

  useEffect(() => {
    if (!subscriptionId || !userId) return;

    console.log(`🔄 Setting up subscription status subscription for ${subscriptionId}`);
    
    const subscription = subscribeToSubscriptionStatus(
      subscriptionId,
      userId,
      (update) => {
        console.log('📨 Received subscription status update:', update);
        setSubscription(update);
        setError(null);
      },
      (error) => {
        console.error('❌ Subscription status subscription error:', error);
        setError('Failed to connect to real-time updates');
        setIsConnected(false);
      }
    );

    // Track connection status
    subscription.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setIsConnected(true);
        setError(null);
      } else if (status === 'CHANNEL_ERROR') {
        setIsConnected(false);
        setError('Connection failed');
      }
    });

    subscriptionRef.current = subscription;

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
      setIsConnected(false);
    };
  }, [subscriptionId, userId]);

  return {
    subscription,
    isConnected,
    error,
  };
}

/**
 * Hook to monitor overall realtime connection health
 */
export function useRealtimeConnection() {
  const [isHealthy, setIsHealthy] = useState(true);
  const [connectionCount, setConnectionCount] = useState(0);

  useEffect(() => {
    const checkHealth = () => {
      try {
        // This would need to be implemented in the realtime.ts file
        // const status = getRealtimeStatus();
        // setIsHealthy(status.every(channel => channel.state === 'joined'));
        // setConnectionCount(status.length);
      } catch (error) {
        setIsHealthy(false);
      }
    };

    const interval = setInterval(checkHealth, 5000);
    checkHealth(); // Initial check

    return () => clearInterval(interval);
  }, []);

  return {
    isHealthy,
    connectionCount,
  };
}