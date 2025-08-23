'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';
import type { Question, Answer } from '../QuestionRenderer';

interface ShortAnswerQuestionProps {
  question: Question;
  answer?: Answer;
  onAnswerChange: (answer: Partial<Answer>) => void;
  readonly?: boolean;
  showFeedback?: boolean;
  maxLength?: number;
}

export default function ShortAnswerQuestion({
  question,
  answer,
  onAnswerChange,
  readonly = false,
  showFeedback = false,
  maxLength = 500,
}: ShortAnswerQuestionProps) {
  const t = useTranslations();
  const [localValue, setLocalValue] = useState(answer?.answerText || '');
  const [charCount, setCharCount] = useState(answer?.answerText?.length || 0);

  // Sync local state with answer prop
  useEffect(() => {
    if (answer?.answerText !== localValue) {
      setLocalValue(answer?.answerText || '');
      setCharCount(answer?.answerText?.length || 0);
    }
  }, [answer?.answerText]);

  const handleTextChange = (value: string) => {
    if (readonly) return;
    
    // Enforce character limit
    if (value.length > maxLength) {
      value = value.substring(0, maxLength);
    }
    
    setLocalValue(value);
    setCharCount(value.length);
    onAnswerChange({ answerText: value });
  };

  const getCharCountColor = (): string => {
    const percentage = (charCount / maxLength) * 100;
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 75) return 'text-orange-600';
    return 'text-gray-500';
  };

  const isEmpty = !localValue.trim();
  const wordCount = localValue.trim() ? localValue.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-4">
      {/* Text Input */}
      <div className="relative">
        <textarea
          value={localValue}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={readonly ? t('examination.noAnswerProvided') : t('examination.shortAnswerPlaceholder')}
          disabled={readonly}
          className={`w-full p-4 border-2 rounded-lg resize-none transition-colors duration-200 ${
            readonly
              ? 'bg-gray-50 border-gray-200 text-gray-700 cursor-default'
              : 'border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent hover:border-gray-300'
          } ${
            showFeedback && isEmpty
              ? 'border-orange-300 bg-orange-50'
              : ''
          }`}
          rows={6}
          dir="auto"
        />
        
        {/* Character/Word Count */}
        {!readonly && (
          <div className="absolute bottom-2 left-2 flex items-center gap-4 text-xs">
            <span className={getCharCountColor()}>
              {charCount}/{maxLength} {t('examination.characters')}
            </span>
            <span className="text-gray-500">
              {wordCount} {t('examination.words')}
            </span>
          </div>
        )}
      </div>

      {/* Answer Guidelines */}
      {!readonly && !showFeedback && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Icon name="info" className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-700">
              <h4 className="font-medium mb-2">{t('examination.shortAnswerGuidelines')}</h4>
              <ul className="space-y-1 text-sm">
                <li>• {t('examination.guideline1')}</li>
                <li>• {t('examination.guideline2')}</li>
                <li>• {t('examination.guideline3')}</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Display */}
      {showFeedback && (
        <div className="space-y-4">
          {isEmpty ? (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <Icon name="alert-triangle" className="w-5 h-5 text-orange-600" />
                <span className="text-sm font-medium text-orange-800">
                  {t('examination.noAnswerProvided')}
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-800 mb-2">
                {t('examination.submittedAnswer')}
              </h4>
              <div className="text-sm text-gray-600 space-y-2">
                <p>
                  <span className="font-medium">{t('examination.length')}: </span>
                  {charCount} {t('examination.characters')}, {wordCount} {t('examination.words')}
                </p>
                <div className="mt-3 p-3 bg-white border border-gray-200 rounded text-gray-900">
                  {localValue}
                </div>
              </div>
            </div>
          )}

          {/* Manual Evaluation Notice */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Icon name="clock" className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-yellow-700">
                <h4 className="font-medium mb-1">{t('examination.manualEvaluation')}</h4>
                <p>{t('examination.manualEvaluationDescription')}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Read-only Answer Display */}
      {readonly && !showFeedback && !isEmpty && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-800 mb-2">
            {t('examination.studentAnswer')}
          </h4>
          <div className="text-gray-700 whitespace-pre-wrap">{localValue}</div>
        </div>
      )}
    </div>
  );
}