import { useEffect, useState, useRef } from 'react';
import { api } from '@/lib/api';
import { toast } from 'sonner';

/**
 * Hook for real-time examination answer updates with auto-save functionality
 * Provides live feedback on answer saving status
 */
export function useExaminationAutoSave(submissionId: string | null) {
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const connectionRef = useRef<{ unsubscribe: () => void } | null>(null);

  // Subscribe to answer updates
  api.realtime.subscribeToAnswerUpdates.useSubscription(
    { submissionId: submissionId! },
    {
      enabled: !!submissionId,
      onData: (data) => {
        setLastSavedAt(data.lastAutoSaveAt);
        setSaveStatus('saved');
        
        // Reset to idle after 2 seconds
        setTimeout(() => setSaveStatus('idle'), 2000);
      },
      onError: (error) => {
        console.error('Real-time answer updates error:', error);
        setSaveStatus('error');
        toast.error('Connection lost. Your answers may not be auto-saved.');
      },
    }
  );

  // Indicate saving status when needed
  const indicateSaving = () => {
    setSaveStatus('saving');
  };

  return {
    lastSavedAt,
    saveStatus,
    indicateSaving,
  };
}

/**
 * Hook for real-time evaluation status tracking
 * Students can see live updates on their submission evaluation progress
 */
export function useEvaluationStatus(submissionId: string | null) {
  const [evaluationData, setEvaluationData] = useState<{
    status: 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
    evaluatedBy?: string;
    evaluatedAt?: Date;
    totalPoints?: number;
    obtainedPoints?: number;
    percentage?: number;
    passed?: boolean;
    overallFeedback?: string;
    updatedAt: Date;
  } | null>(null);

  api.realtime.subscribeToEvaluationStatus.useSubscription(
    { submissionId: submissionId! },
    {
      enabled: !!submissionId,
      onData: (data) => {
        setEvaluationData(data);
        
        // Show notifications for status changes
        switch (data.status) {
          case 'UNDER_EVALUATION':
            toast.info('Your examination is now being evaluated');
            break;
          case 'EVALUATION_COMPLETE':
            if (data.passed) {
              toast.success('Congratulations! You passed the examination');
            } else {
              toast.info('Your examination has been evaluated');
            }
            break;
        }
      },
      onError: (error) => {
        console.error('Real-time evaluation status error:', error);
        toast.error('Unable to track evaluation status in real-time');
      },
    }
  );

  return evaluationData;
}

/**
 * Hook for real-time subscription status updates
 * Users can track their subscription approval status live
 */
export function useSubscriptionStatus(subscriptionId: string | null) {
  const [subscriptionData, setSubscriptionData] = useState<{
    status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'ACTIVE' | 'EXPIRED';
    paymentStatus: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
    adminNotes?: string;
    approvedAt?: Date;
    approvedBy?: string;
    updatedAt: Date;
  } | null>(null);

  api.realtime.subscribeToSubscriptionStatus.useSubscription(
    { subscriptionId: subscriptionId! },
    {
      enabled: !!subscriptionId,
      onData: (data) => {
        setSubscriptionData(data);
        
        // Show notifications for important status changes
        switch (data.status) {
          case 'UNDER_REVIEW':
            toast.info('Your subscription is now under review');
            break;
          case 'APPROVED':
            toast.success('Your subscription has been approved! You now have access to the course.');
            break;
          case 'REJECTED':
            toast.error('Your subscription was rejected. Please check the admin notes for details.');
            break;
          case 'ACTIVE':
            toast.success('Your subscription is now active!');
            break;
        }
      },
      onError: (error) => {
        console.error('Real-time subscription status error:', error);
        toast.error('Unable to track subscription status in real-time');
      },
    }
  );

  return subscriptionData;
}

/**
 * Hook for real-time evaluation queue updates (Admin only)
 * Admins can see live updates to the evaluation queue
 */
export function useEvaluationQueue() {
  const [queueData, setQueueData] = useState<{
    queueLength: number;
    pendingSubmissions: number;
    inProgressSubmissions: number;
    newSubmissionIds: string[];
    prioritySubmissions: number;
  } | null>(null);

  const [newSubmissionCount, setNewSubmissionCount] = useState(0);

  api.realtime.subscribeToEvaluationQueue.useSubscription(
    undefined,
    {
      onData: (data) => {
        setQueueData(data);
        
        // Track new submissions and show notifications
        if (data.newSubmissionIds.length > 0) {
          setNewSubmissionCount(prev => prev + data.newSubmissionIds.length);
          toast.info(`${data.newSubmissionIds.length} new submission(s) added to evaluation queue`);
        }
      },
      onError: (error) => {
        console.error('Real-time evaluation queue error:', error);
        toast.error('Unable to track evaluation queue in real-time');
      },
    }
  );

  // Function to reset new submission count (when admin views the queue)
  const resetNewSubmissionCount = () => {
    setNewSubmissionCount(0);
  };

  return {
    queueData,
    newSubmissionCount,
    resetNewSubmissionCount,
  };
}

/**
 * Hook for real-time enrollment notifications (Admin only)
 * Admins can see live enrollment and subscription activity
 */
export function useEnrollmentNotifications() {
  const [notifications, setNotifications] = useState<Array<{
    id: string;
    type: 'NEW_SUBSCRIPTION' | 'PAYMENT_UPLOAD' | 'STATUS_CHANGE';
    subscriptionId: string;
    userId: string;
    courseId: string;
    courseName: string;
    userName: string;
    paymentMethod: string;
    status: string;
    timestamp: Date;
    read: boolean;
  }>>([]);

  api.realtime.subscribeToEnrollmentNotifications.useSubscription(
    undefined,
    {
      onData: (data) => {
        const notification = {
          id: `${data.subscriptionId}-${Date.now()}`,
          ...data,
          read: false,
        };

        setNotifications(prev => [notification, ...prev.slice(0, 49)]); // Keep last 50 notifications
        
        // Show toast notifications for important events
        switch (data.type) {
          case 'NEW_SUBSCRIPTION':
            toast.info(`New subscription: ${data.userName} enrolled in ${data.courseName}`);
            break;
          case 'PAYMENT_UPLOAD':
            toast.info(`Payment proof uploaded: ${data.userName} for ${data.courseName}`);
            break;
          case 'STATUS_CHANGE':
            if (data.status === 'APPROVED') {
              toast.success(`Subscription approved: ${data.userName} for ${data.courseName}`);
            }
            break;
        }
      },
      onError: (error) => {
        console.error('Real-time enrollment notifications error:', error);
        toast.error('Unable to receive enrollment notifications in real-time');
      },
    }
  );

  // Function to mark notifications as read
  const markAsRead = (notificationId: string) => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === notificationId
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  // Function to mark all notifications as read
  const markAllAsRead = () => {
    setNotifications(prev =>
      prev.map(notification => ({ ...notification, read: true }))
    );
  };

  // Get count of unread notifications
  const unreadCount = notifications.filter(n => !n.read).length;

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  };
}

/**
 * Helper hook to manage real-time connection status
 * Provides connection health information
 */
export function useRealtimeConnection() {
  const [isConnected, setIsConnected] = useState(true);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  // In a real implementation, you would use Supabase's connection status events
  // For now, we'll use a simple approach

  useEffect(() => {
    const handleOnline = () => {
      setIsConnected(true);
      setReconnectAttempts(0);
    };

    const handleOffline = () => {
      setIsConnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const forceReconnect = () => {
    setReconnectAttempts(prev => prev + 1);
    // In practice, you would trigger a Supabase reconnection here
  };

  return {
    isConnected,
    reconnectAttempts,
    forceReconnect,
  };
}