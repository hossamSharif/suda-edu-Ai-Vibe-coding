'use client';

import React from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { useRealtimeConnection } from '@/hooks/useRealtimeUpdates';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';

/**
 * Real-time connection status indicator
 * Shows connection health and provides reconnection options
 */
export function RealtimeStatus() {
  const t = useTranslations();
  const { isConnected, reconnectAttempts, forceReconnect } = useRealtimeConnection();

  if (isConnected) {
    return (
      <div className="flex items-center space-x-2 text-green-600 text-sm">
        <Wifi className="h-4 w-4" />
        <span>{t('common.connected')}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2 text-red-600 text-sm">
      <WifiOff className="h-4 w-4" />
      <span>{t('common.disconnected')}</span>
      {reconnectAttempts > 0 && (
        <span className="text-xs text-gray-500">
          ({t('common.attemptCount', { count: reconnectAttempts })})
        </span>
      )}
      <Button
        variant="outline"
        size="sm"
        onClick={forceReconnect}
        className="ml-2"
      >
        <RefreshCw className="h-3 w-3 mr-1" />
        {t('common.reconnect')}
      </Button>
    </div>
  );
}

/**
 * Auto-save status indicator with real-time updates
 * Shows the current save status and last saved time
 */
interface AutoSaveStatusProps {
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  lastSavedAt: Date | null;
}

export function AutoSaveStatus({ saveStatus, lastSavedAt }: AutoSaveStatusProps) {
  const t = useTranslations();

  const getStatusColor = () => {
    switch (saveStatus) {
      case 'saving':
        return 'text-blue-600';
      case 'saved':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-gray-500';
    }
  };

  const getStatusText = () => {
    switch (saveStatus) {
      case 'saving':
        return t('examination.saving');
      case 'saved':
        return t('examination.saved');
      case 'error':
        return t('examination.saveError');
      default:
        return t('examination.autoSave');
    }
  };

  const formatLastSaved = (date: Date | null) => {
    if (!date) return '';
    
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) {
      return t('examination.savedJustNow');
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return t('examination.savedMinutesAgo', { minutes });
    } else {
      return t('examination.savedAt', { 
        time: date.toLocaleTimeString(undefined, { 
          hour: '2-digit', 
          minute: '2-digit' 
        })
      });
    }
  };

  return (
    <div className="flex items-center space-x-2">
      <div className={`flex items-center space-x-1 text-sm ${getStatusColor()}`}>
        {saveStatus === 'saving' && (
          <RefreshCw className="h-3 w-3 animate-spin" />
        )}
        <span>{getStatusText()}</span>
      </div>
      {lastSavedAt && saveStatus !== 'saving' && (
        <span className="text-xs text-gray-500">
          {formatLastSaved(lastSavedAt)}
        </span>
      )}
    </div>
  );
}

/**
 * Evaluation status indicator with real-time updates
 * Shows current evaluation progress and status
 */
interface EvaluationStatusProps {
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
  evaluatedAt?: Date;
  passed?: boolean;
}

export function EvaluationStatus({ status, evaluatedAt, passed }: EvaluationStatusProps) {
  const t = useTranslations();

  const getStatusColor = () => {
    switch (status) {
      case 'IN_PROGRESS':
        return 'text-blue-600';
      case 'SUBMITTED':
        return 'text-yellow-600';
      case 'UNDER_EVALUATION':
        return 'text-orange-600';
      case 'EVALUATION_COMPLETE':
        return passed ? 'text-green-600' : 'text-red-600';
      default:
        return 'text-gray-500';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'IN_PROGRESS':
        return t('examination.statusInProgress');
      case 'SUBMITTED':
        return t('examination.statusSubmitted');
      case 'UNDER_EVALUATION':
        return t('examination.statusUnderEvaluation');
      case 'EVALUATION_COMPLETE':
        return passed 
          ? t('examination.statusPassed') 
          : t('examination.statusFailed');
      default:
        return t('examination.statusUnknown');
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'UNDER_EVALUATION':
        return <RefreshCw className="h-4 w-4 animate-spin" />;
      default:
        return null;
    }
  };

  return (
    <div className={`flex items-center space-x-2 ${getStatusColor()}`}>
      {getStatusIcon()}
      <span className="font-medium">{getStatusText()}</span>
      {evaluatedAt && (
        <span className="text-xs text-gray-500">
          {t('examination.evaluatedAt', {
            time: evaluatedAt.toLocaleString()
          })}
        </span>
      )}
    </div>
  );
}