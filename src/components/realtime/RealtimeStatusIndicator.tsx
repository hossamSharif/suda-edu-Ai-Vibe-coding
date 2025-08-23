'use client';

import { useEffect, useState } from 'react';
import { Wifi, WifiOff, Clock, CheckCircle, AlertCircle, X } from 'lucide-react';
import { useRealtimeConnection } from '@/hooks/useRealtime';

interface RealtimeStatusIndicatorProps {
  className?: string;
  showDetails?: boolean;
}

export function RealtimeStatusIndicator({ 
  className = '', 
  showDetails = false 
}: RealtimeStatusIndicatorProps) {
  const { isHealthy, connectionCount } = useRealtimeConnection();
  const [isVisible, setIsVisible] = useState(true);

  // Auto-hide after successful connection
  useEffect(() => {
    if (isHealthy && connectionCount > 0) {
      const timer = setTimeout(() => {
        if (!showDetails) setIsVisible(false);
      }, 3000);
      return () => clearTimeout(timer);
    } else {
      setIsVisible(true);
    }
  }, [isHealthy, connectionCount, showDetails]);

  if (!isVisible && !showDetails) return null;

  const getStatus = () => {
    if (!isHealthy || connectionCount === 0) {
      return {
        icon: <WifiOff className="h-4 w-4" />,
        text: 'غير متصل',
        textEn: 'Disconnected',
        className: 'bg-red-100 text-red-800 border-red-200'
      };
    }

    return {
      icon: <Wifi className="h-4 w-4" />,
      text: 'متصل',
      textEn: 'Connected',
      className: 'bg-green-100 text-green-800 border-green-200'
    };
  };

  const status = getStatus();

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-sm font-medium ${status.className} ${className}`} dir="rtl">
      {status.icon}
      <span>{status.text}</span>
      {showDetails && (
        <span className="text-xs opacity-75">
          ({connectionCount} اتصال)
        </span>
      )}
    </div>
  );
}

interface ExaminationStatusBadgeProps {
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
  isRealtime?: boolean;
  className?: string;
}

export function ExaminationStatusBadge({ 
  status, 
  isRealtime = false, 
  className = '' 
}: ExaminationStatusBadgeProps) {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'IN_PROGRESS':
        return {
          icon: <Clock className="h-4 w-4" />,
          text: 'جارٍ أداء الامتحان',
          textEn: 'In Progress',
          className: 'bg-blue-100 text-blue-800 border-blue-200'
        };
      case 'SUBMITTED':
        return {
          icon: <CheckCircle className="h-4 w-4" />,
          text: 'تم التسليم',
          textEn: 'Submitted',
          className: 'bg-yellow-100 text-yellow-800 border-yellow-200'
        };
      case 'UNDER_EVALUATION':
        return {
          icon: <AlertCircle className="h-4 w-4 animate-pulse" />,
          text: 'تحت التقييم',
          textEn: 'Under Evaluation',
          className: 'bg-orange-100 text-orange-800 border-orange-200'
        };
      case 'EVALUATION_COMPLETE':
        return {
          icon: <CheckCircle className="h-4 w-4" />,
          text: 'اكتمل التقييم',
          textEn: 'Evaluation Complete',
          className: 'bg-green-100 text-green-800 border-green-200'
        };
      default:
        return {
          icon: <AlertCircle className="h-4 w-4" />,
          text: 'حالة غير معروفة',
          textEn: 'Unknown Status',
          className: 'bg-gray-100 text-gray-800 border-gray-200'
        };
    }
  };

  const config = getStatusConfig(status);

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-sm font-medium ${config.className} ${className}`} dir="rtl">
      {config.icon}
      <span>{config.text}</span>
      {isRealtime && (
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-current rounded-full animate-ping opacity-75"></div>
          <span className="text-xs opacity-75">مباشر</span>
        </div>
      )}
    </div>
  );
}

interface AutoSaveIndicatorProps {
  questionId: string;
  saveStatus: {
    status: 'idle' | 'saving' | 'saved' | 'error';
    error?: string;
    lastSaved?: string;
  };
  className?: string;
}

export function AutoSaveIndicator({ 
  questionId, 
  saveStatus, 
  className = '' 
}: AutoSaveIndicatorProps) {
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (saveStatus.status === 'saved') {
      setShowSuccess(true);
      const timer = setTimeout(() => setShowSuccess(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [saveStatus.status]);

  const getIndicator = () => {
    switch (saveStatus.status) {
      case 'saving':
        return {
          icon: <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />,
          text: 'جارٍ الحفظ...',
          className: 'text-blue-600'
        };
      case 'saved':
        return {
          icon: <CheckCircle className="h-3 w-3" />,
          text: showSuccess ? 'تم الحفظ' : `آخر حفظ: ${new Date(saveStatus.lastSaved || '').toLocaleTimeString('ar-SA')}`,
          className: showSuccess ? 'text-green-600' : 'text-gray-500'
        };
      case 'error':
        return {
          icon: <AlertCircle className="h-3 w-3" />,
          text: 'خطأ في الحفظ',
          className: 'text-red-600'
        };
      case 'idle':
      default:
        return null;
    }
  };

  const indicator = getIndicator();
  
  if (!indicator) return null;

  return (
    <div className={`inline-flex items-center gap-1 text-xs ${indicator.className} ${className}`} dir="rtl">
      {indicator.icon}
      <span>{indicator.text}</span>
    </div>
  );
}

interface NotificationToastProps {
  notification: {
    id: string;
    type: string;
    title: string;
    message: string;
    createdAt: string;
  };
  onClose: () => void;
  className?: string;
}

export function NotificationToast({ 
  notification, 
  onClose, 
  className = '' 
}: NotificationToastProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onClose, 300); // Allow fade out animation
    }, 5000);

    return () => clearTimeout(timer);
  }, [onClose]);

  const getTypeConfig = (type: string) => {
    switch (type) {
      case 'EVALUATION_COMPLETE':
        return {
          icon: <CheckCircle className="h-5 w-5" />,
          className: 'bg-green-50 border-green-200 text-green-800'
        };
      case 'CERTIFICATE_ISSUED':
        return {
          icon: <CheckCircle className="h-5 w-5" />,
          className: 'bg-blue-50 border-blue-200 text-blue-800'
        };
      default:
        return {
          icon: <AlertCircle className="h-5 w-5" />,
          className: 'bg-gray-50 border-gray-200 text-gray-800'
        };
    }
  };

  const config = getTypeConfig(notification.type);

  return (
    <div 
      className={`
        fixed top-4 right-4 z-50 max-w-sm w-full bg-white border rounded-lg shadow-lg p-4
        transition-all duration-300 transform
        ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
        ${config.className} ${className}
      `}
      dir="rtl"
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          {config.icon}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium">{notification.title}</h4>
          <p className="text-sm opacity-90 mt-1">{notification.message}</p>
          <p className="text-xs opacity-75 mt-2">
            {new Date(notification.createdAt).toLocaleString('ar-SA')}
          </p>
        </div>
        <button
          onClick={() => {
            setIsVisible(false);
            setTimeout(onClose, 300);
          }}
          className="flex-shrink-0 text-gray-400 hover:text-gray-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}