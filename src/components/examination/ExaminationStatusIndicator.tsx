'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';

export type ExaminationStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';

interface ExaminationStatusIndicatorProps {
  status: ExaminationStatus;
  submittedAt?: Date;
  evaluatedAt?: Date;
  size?: 'sm' | 'md' | 'lg';
  showProgress?: boolean;
  className?: string;
}

export default function ExaminationStatusIndicator({
  status,
  submittedAt,
  evaluatedAt,
  size = 'md',
  showProgress = true,
  className = '',
}: ExaminationStatusIndicatorProps) {
  const t = useTranslations();

  const statusSteps = [
    {
      key: 'SUBMITTED',
      label: t('exam.submitted'),
      description: t('examination.statusDescriptions.submitted'),
      icon: 'check-circle',
    },
    {
      key: 'UNDER_EVALUATION',
      label: t('exam.underEvaluation'),
      description: t('examination.statusDescriptions.underEvaluation'),
      icon: 'clock',
    },
    {
      key: 'EVALUATION_COMPLETE',
      label: t('exam.evaluationComplete'),
      description: t('examination.statusDescriptions.evaluationComplete'),
      icon: 'award',
    },
  ];

  const getCurrentStepIndex = (): number => {
    if (status === 'IN_PROGRESS') return -1;
    if (status === 'SUBMITTED') return 0;
    if (status === 'UNDER_EVALUATION') return 1;
    if (status === 'EVALUATION_COMPLETE') return 2;
    return -1;
  };

  const getStepStatus = (stepIndex: number): 'completed' | 'current' | 'upcoming' => {
    const currentIndex = getCurrentStepIndex();
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'current';
    return 'upcoming';
  };

  const getStepClasses = (stepStatus: 'completed' | 'current' | 'upcoming'): string => {
    const baseClasses = 'flex items-center justify-center rounded-full border-2 transition-all duration-200';
    
    const sizeClasses = {
      sm: 'w-8 h-8 text-sm',
      md: 'w-10 h-10 text-base',
      lg: 'w-12 h-12 text-lg',
    };

    switch (stepStatus) {
      case 'completed':
        return `${baseClasses} ${sizeClasses[size]} bg-green-100 border-green-500 text-green-700`;
      case 'current':
        return `${baseClasses} ${sizeClasses[size]} bg-blue-100 border-blue-500 text-blue-700 animate-pulse`;
      case 'upcoming':
        return `${baseClasses} ${sizeClasses[size]} bg-gray-100 border-gray-300 text-gray-500`;
      default:
        return `${baseClasses} ${sizeClasses[size]} bg-gray-100 border-gray-300 text-gray-500`;
    }
  };

  const getConnectorClasses = (stepIndex: number): string => {
    const currentIndex = getCurrentStepIndex();
    const isCompleted = stepIndex < currentIndex;
    return `flex-1 h-0.5 mx-4 ${isCompleted ? 'bg-green-500' : 'bg-gray-300'}`;
  };

  const formatDateTime = (date: Date): string => {
    return date.toLocaleString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusMessage = (): { message: string; color: string } => {
    switch (status) {
      case 'IN_PROGRESS':
        return {
          message: t('examination.statusMessages.inProgress'),
          color: 'text-blue-600',
        };
      case 'SUBMITTED':
        return {
          message: t('examination.statusMessages.submitted'),
          color: 'text-green-600',
        };
      case 'UNDER_EVALUATION':
        return {
          message: t('examination.statusMessages.underEvaluation'),
          color: 'text-orange-600',
        };
      case 'EVALUATION_COMPLETE':
        return {
          message: t('examination.statusMessages.evaluationComplete'),
          color: 'text-green-600',
        };
      default:
        return {
          message: t('examination.statusMessages.unknown'),
          color: 'text-gray-600',
        };
    }
  };

  const statusMessage = getStatusMessage();

  // For in-progress status, show a simple indicator
  if (status === 'IN_PROGRESS') {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <div className="flex items-center justify-center w-8 h-8 bg-blue-100 border-2 border-blue-500 rounded-full">
          <Icon name="edit" className="w-4 h-4 text-blue-600" />
        </div>
        <div>
          <p className={`font-medium ${statusMessage.color}`}>
            {statusMessage.message}
          </p>
          <p className="text-sm text-gray-500">
            {t('examination.statusMessages.inProgressDescription')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Current Status Summary */}
      <div className="mb-6 text-center">
        <p className={`text-lg font-semibold ${statusMessage.color}`}>
          {statusMessage.message}
        </p>
        {submittedAt && (
          <p className="text-sm text-gray-600 mt-1">
            {t('examination.submittedOn')}: {formatDateTime(submittedAt)}
          </p>
        )}
        {evaluatedAt && (
          <p className="text-sm text-gray-600 mt-1">
            {t('examination.evaluatedOn')}: {formatDateTime(evaluatedAt)}
          </p>
        )}
      </div>

      {/* Progress Steps */}
      {showProgress && (
        <div className="flex items-center">
          {statusSteps.map((step, index) => {
            const stepStatus = getStepStatus(index);
            const isLast = index === statusSteps.length - 1;

            return (
              <React.Fragment key={step.key}>
                {/* Step Circle */}
                <div className="flex flex-col items-center">
                  <div className={getStepClasses(stepStatus)}>
                    <Icon 
                      name={step.icon as any} 
                      className={`${size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-5 h-5' : 'w-6 h-6'}`} 
                    />
                  </div>
                  
                  {/* Step Label */}
                  <div className="mt-2 text-center max-w-20">
                    <p className={`text-xs font-medium ${
                      stepStatus === 'completed' ? 'text-green-700' :
                      stepStatus === 'current' ? 'text-blue-700' :
                      'text-gray-500'
                    }`}>
                      {step.label}
                    </p>
                  </div>
                </div>

                {/* Connector Line */}
                {!isLast && (
                  <div className={getConnectorClasses(index)} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Detailed Status Information */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="text-sm font-medium text-gray-900 mb-2">
          {t('examination.statusDetails')}
        </h4>
        
        {status === 'SUBMITTED' && (
          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <Icon name="check" className="w-4 h-4 text-green-600" />
              <span>{t('examination.examSubmittedSuccessfully')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Icon name="clock" className="w-4 h-4 text-orange-600" />
              <span>{t('examination.awaitingEvaluation')}</span>
            </div>
          </div>
        )}

        {status === 'UNDER_EVALUATION' && (
          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <Icon name="user" className="w-4 h-4 text-blue-600" />
              <span>{t('examination.evaluatorAssigned')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Icon name="edit" className="w-4 h-4 text-orange-600" />
              <span>{t('examination.evaluationInProgress')}</span>
            </div>
            <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded text-blue-800">
              <p className="text-xs">
                {t('examination.evaluationTimeframe')}
              </p>
            </div>
          </div>
        )}

        {status === 'EVALUATION_COMPLETE' && (
          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <Icon name="check-circle" className="w-4 h-4 text-green-600" />
              <span>{t('examination.evaluationCompleted')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Icon name="file-text" className="w-4 h-4 text-blue-600" />
              <span>{t('examination.resultsAvailable')}</span>
            </div>
            <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded text-green-800">
              <p className="text-xs">
                {t('examination.certificateEligibility')}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}