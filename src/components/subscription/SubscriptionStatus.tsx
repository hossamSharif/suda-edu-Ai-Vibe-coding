'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  RefreshCw,
  FileText,
  CreditCard,
  Eye,
  Download,
  MessageSquare,
  Calendar,
  User,
  Building
} from 'lucide-react';

interface SubscriptionStatusProps {
  subscription: {
    id: string;
    status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'ACTIVE' | 'EXPIRED';
    subscriptionType: 'FREE' | 'PAID' | 'OFFLINE_PAYMENT';
    paymentMethod?: 'STRIPE' | 'BANK_TRANSFER' | 'CASH' | 'FREE';
    paymentStatus?: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
    amount?: number;
    currency?: string;
    createdAt: string;
    approvedAt?: string;
    approvedBy?: string;
    adminNotes?: string;
    paymentProof?: string[];
    course: {
      id: string;
      title: string;
      organization?: {
        name: string;
      };
    };
  };
  onRetry?: () => void;
  onViewCourse?: () => void;
  className?: string;
}

export function SubscriptionStatus({
  subscription,
  onRetry,
  onViewCourse,
  className = ''
}: SubscriptionStatusProps) {
  const t = useTranslations('subscription');
  const [timeAgo, setTimeAgo] = useState('');

  useEffect(() => {
    const updateTimeAgo = () => {
      const now = new Date().getTime();
      const created = new Date(subscription.createdAt).getTime();
      const diffInMinutes = Math.floor((now - created) / (1000 * 60));
      
      if (diffInMinutes < 1) {
        setTimeAgo(t('justNow'));
      } else if (diffInMinutes < 60) {
        setTimeAgo(t('minutesAgo', { count: diffInMinutes }));
      } else if (diffInMinutes < 1440) {
        const hours = Math.floor(diffInMinutes / 60);
        setTimeAgo(t('hoursAgo', { count: hours }));
      } else {
        const days = Math.floor(diffInMinutes / 1440);
        setTimeAgo(t('daysAgo', { count: days }));
      }
    };

    updateTimeAgo();
    const interval = setInterval(updateTimeAgo, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [subscription.createdAt, t]);

  const getStatusConfig = () => {
    switch (subscription.status) {
      case 'PENDING':
        return {
          icon: <Clock className="h-6 w-6" />,
          title: t('pending'),
          description: t('pendingDescription'),
          color: 'text-yellow-600',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          showRetry: false
        };
      case 'UNDER_REVIEW':
        return {
          icon: <RefreshCw className="h-6 w-6 animate-spin" />,
          title: t('underReview'),
          description: t('underReviewDescription'),
          color: 'text-blue-600',
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200',
          showRetry: false
        };
      case 'APPROVED':
      case 'ACTIVE':
        return {
          icon: <CheckCircle className="h-6 w-6" />,
          title: t('approved'),
          description: t('approvedDescription'),
          color: 'text-green-600',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
          showRetry: false
        };
      case 'REJECTED':
        return {
          icon: <XCircle className="h-6 w-6" />,
          title: t('rejected'),
          description: t('rejectedDescription'),
          color: 'text-red-600',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          showRetry: true
        };
      case 'EXPIRED':
        return {
          icon: <AlertCircle className="h-6 w-6" />,
          title: t('expired'),
          description: t('expiredDescription'),
          color: 'text-gray-600',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          showRetry: true
        };
      default:
        return {
          icon: <AlertCircle className="h-6 w-6" />,
          title: t('unknown'),
          description: t('unknownDescription'),
          color: 'text-gray-600',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          showRetry: false
        };
    }
  };

  const getPaymentMethodIcon = () => {
    switch (subscription.paymentMethod) {
      case 'STRIPE':
        return <CreditCard className="h-4 w-4" />;
      case 'BANK_TRANSFER':
        return <Building className="h-4 w-4" />;
      case 'CASH':
        return <User className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getPaymentMethodText = () => {
    switch (subscription.paymentMethod) {
      case 'STRIPE':
        return t('creditCard');
      case 'BANK_TRANSFER':
        return t('bankTransfer');
      case 'CASH':
        return t('cash');
      case 'FREE':
        return t('free');
      default:
        return t('unknown');
    }
  };

  const formatPrice = (amount?: number, currency?: string) => {
    if (!amount || amount === 0) {
      return t('free');
    }

    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: currency || 'SAR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const statusConfig = getStatusConfig();

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${statusConfig.borderColor} ${className}`} dir="rtl">
      <div className={`p-6 ${statusConfig.bgColor} rounded-t-lg border-b ${statusConfig.borderColor}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={statusConfig.color}>
              {statusConfig.icon}
            </div>
            <div>
              <h3 className={`text-lg font-semibold ${statusConfig.color}`}>
                {statusConfig.title}
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                {statusConfig.description}
              </p>
            </div>
          </div>
          
          <div className="text-left">
            <p className="text-sm text-gray-500">{timeAgo}</p>
            <p className="text-xs text-gray-400">
              {new Date(subscription.createdAt).toLocaleDateString('ar-SA')}
            </p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Course Information */}
        <div className="space-y-2">
          <h4 className="font-medium text-gray-900">{t('courseDetails')}</h4>
          <div className="bg-gray-50 rounded-lg p-4">
            <h5 className="font-medium text-gray-900">{subscription.course.title}</h5>
            {subscription.course.organization && (
              <p className="text-sm text-gray-600 mt-1">
                {subscription.course.organization.name}
              </p>
            )}
          </div>
        </div>

        {/* Payment Information */}
        <div className="space-y-3">
          <h4 className="font-medium text-gray-900">{t('paymentInformation')}</h4>
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">{t('subscriptionType')}:</span>
              <div className="flex items-center gap-2 mt-1">
                {getPaymentMethodIcon()}
                <span className="font-medium">{getPaymentMethodText()}</span>
              </div>
            </div>
            
            <div>
              <span className="text-gray-600">{t('amount')}:</span>
              <p className="font-medium mt-1">
                {formatPrice(subscription.amount, subscription.currency)}
              </p>
            </div>
          </div>

          {/* Payment Status */}
          {subscription.paymentStatus && subscription.subscriptionType !== 'FREE' && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-600">{t('paymentStatus')}:</span>
              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                subscription.paymentStatus === 'COMPLETED' 
                  ? 'bg-green-100 text-green-800'
                  : subscription.paymentStatus === 'FAILED'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {subscription.paymentStatus === 'COMPLETED' && <CheckCircle className="h-3 w-3" />}
                {subscription.paymentStatus === 'FAILED' && <XCircle className="h-3 w-3" />}
                {subscription.paymentStatus === 'PENDING' && <Clock className="h-3 w-3" />}
                {t(`paymentStatus.${subscription.paymentStatus.toLowerCase()}`)}
              </span>
            </div>
          )}
        </div>

        {/* Payment Proof (for offline payments) */}
        {subscription.paymentProof && subscription.paymentProof.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">{t('paymentProof')}</h4>
            <div className="flex flex-wrap gap-3">
              {subscription.paymentProof.map((proofUrl, index) => (
                <a
                  key={index}
                  href={proofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <FileText className="h-4 w-4" />
                  <span className="text-sm">{t('viewProof')} {index + 1}</span>
                  <Eye className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Admin Notes */}
        {subscription.adminNotes && (
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">{t('adminNotes')}</h4>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <MessageSquare className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-blue-800">{subscription.adminNotes}</p>
              </div>
            </div>
          </div>
        )}

        {/* Approval Information */}
        {subscription.approvedAt && subscription.approvedBy && (
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">{t('approvalDetails')}</h4>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                <span>{new Date(subscription.approvedAt).toLocaleDateString('ar-SA')}</span>
              </div>
              <div className="flex items-center gap-1">
                <User className="h-4 w-4" />
                <span>{subscription.approvedBy}</span>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t border-gray-200">
          {(subscription.status === 'APPROVED' || subscription.status === 'ACTIVE') && onViewCourse && (
            <button
              onClick={onViewCourse}
              className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              <Eye className="h-4 w-4" />
              {t('viewCourse')}
            </button>
          )}

          {statusConfig.showRetry && onRetry && (
            <button
              onClick={onRetry}
              className="flex-1 py-2 px-4 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              {t('retrySubscription')}
            </button>
          )}

          {subscription.status === 'UNDER_REVIEW' && (
            <div className="flex-1 py-2 px-4 bg-gray-100 text-gray-500 rounded-lg text-center text-sm">
              {t('waitingForReview')}
            </div>
          )}
        </div>

        {/* Expected Timeline */}
        {(subscription.status === 'PENDING' || subscription.status === 'UNDER_REVIEW') && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-amber-600 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-amber-900 mb-1">
                  {t('expectedTimeline')}
                </p>
                <p className="text-amber-800">
                  {subscription.subscriptionType === 'OFFLINE_PAYMENT'
                    ? t('offlineReviewTimeline')
                    : t('regularReviewTimeline')
                  }
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}