'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';
import type { Question, Answer } from '../QuestionRenderer';

interface EssayQuestionProps {
  question: Question;
  answer?: Answer;
  onAnswerChange: (answer: Partial<Answer>) => void;
  readonly?: boolean;
  showFeedback?: boolean;
  maxLength?: number;
  minLength?: number;
}

export default function EssayQuestion({
  question,
  answer,
  onAnswerChange,
  readonly = false,
  showFeedback = false,
  maxLength = 2000,
  minLength = 50,
}: EssayQuestionProps) {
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
    if (percentage >= 95) return 'text-red-600';
    if (percentage >= 85) return 'text-orange-600';
    return 'text-gray-500';
  };

  const getMinLengthStatus = (): { met: boolean; color: string } => {
    const met = charCount >= minLength;
    return {
      met,
      color: met ? 'text-green-600' : 'text-orange-600'
    };
  };

  const isEmpty = !localValue.trim();
  const wordCount = localValue.trim() ? localValue.trim().split(/\s+/).length : 0;
  const minLengthStatus = getMinLengthStatus();

  return (
    <div className="space-y-4">
      {/* Text Input */}
      <div className="relative">
        <textarea
          value={localValue}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={
            readonly 
              ? t('examination.noAnswerProvided') 
              : t('examination.essayPlaceholder')
          }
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
          rows={12}
          dir="auto"
        />
        
        {/* Character/Word Count and Status */}
        {!readonly && (
          <div className="absolute bottom-2 left-2 flex items-center gap-4 text-xs">
            <span className={minLengthStatus.color}>
              {charCount >= minLength ? (
                <Icon name="check" className="w-3 h-3 inline mr-1" />
              ) : (
                <Icon name="alert-circle" className="w-3 h-3 inline mr-1" />
              )}
              {t('examination.minimumLength')}: {charCount}/{minLength}
            </span>
            <span className={getCharCountColor()}>
              {charCount}/{maxLength} {t('examination.characters')}
            </span>
            <span className="text-gray-500">
              {wordCount} {t('examination.words')}
            </span>
          </div>
        )}
      </div>

      {/* Essay Guidelines */}
      {!readonly && !showFeedback && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Icon name="book-open" className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-700">
              <h4 className="font-medium mb-2">{t('examination.essayGuidelines')}</h4>
              <ul className="space-y-1 text-sm">
                <li>• {t('examination.essayGuideline1')}</li>
                <li>• {t('examination.essayGuideline2')}</li>
                <li>• {t('examination.essayGuideline3')}</li>
                <li>• {t('examination.essayGuideline4')}</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Length Requirements */}
      {!readonly && !showFeedback && (
        <div className="flex items-center gap-4 text-sm">
          <div className={`flex items-center gap-1 ${minLengthStatus.color}`}>
            {minLengthStatus.met ? (
              <Icon name="check-circle" className="w-4 h-4" />
            ) : (
              <Icon name="alert-circle" className="w-4 h-4" />
            )}
            <span>
              {t('examination.minimumRequirement')}: {minLength} {t('examination.characters')}
            </span>
          </div>
          
          {charCount > 0 && (
            <div className="text-gray-500">
              {Math.ceil(wordCount / 50)} {t('examination.estimatedReadingMinutes')}
            </div>
          )}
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
                {t('examination.submittedEssay')}
              </h4>
              <div className="text-sm text-gray-600 space-y-2">
                <div className="flex flex-wrap gap-4">
                  <p>
                    <span className="font-medium">{t('examination.length')}: </span>
                    {charCount} {t('examination.characters')}
                  </p>
                  <p>
                    <span className="font-medium">{t('examination.wordCount')}: </span>
                    {wordCount} {t('examination.words')}
                  </p>
                  <p>
                    <span className="font-medium">{t('examination.readingTime')}: </span>
                    ~{Math.ceil(wordCount / 200)} {t('examination.minutes')}
                  </p>
                </div>
                
                <div className="mt-4 p-4 bg-white border border-gray-200 rounded text-gray-900 leading-relaxed">
                  <div className="whitespace-pre-wrap">{localValue}</div>
                </div>
              </div>
            </div>
          )}

          {/* Length Requirements Check */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="text-sm text-blue-700">
              <h5 className="font-medium mb-2">{t('examination.lengthRequirements')}</h5>
              <div className="space-y-1">
                <div className={`flex items-center gap-2 ${
                  charCount >= minLength ? 'text-green-700' : 'text-orange-700'
                }`}>
                  {charCount >= minLength ? (
                    <Icon name="check" className="w-4 h-4" />
                  ) : (
                    <Icon name="x" className="w-4 h-4" />
                  )}
                  <span>
                    {t('examination.minimumLength')}: {charCount}/{minLength} {t('examination.characters')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Manual Evaluation Notice */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Icon name="user" className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-yellow-700">
                <h4 className="font-medium mb-1">{t('examination.manualEvaluation')}</h4>
                <p>{t('examination.essayEvaluationDescription')}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Read-only Answer Display */}
      {readonly && !showFeedback && !isEmpty && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-800 mb-3">
            {t('examination.studentEssay')}
          </h4>
          <div className="prose prose-sm max-w-none">
            <div className="text-gray-700 whitespace-pre-wrap leading-relaxed">
              {localValue}
            </div>
          </div>
          
          <div className="mt-4 pt-3 border-t border-gray-200 text-xs text-gray-500 flex gap-4">
            <span>{wordCount} {t('examination.words')}</span>
            <span>{charCount} {t('examination.characters')}</span>
          </div>
        </div>
      )}
    </div>
  );
}