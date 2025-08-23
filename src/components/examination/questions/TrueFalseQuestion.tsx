'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';
import type { Question, Answer, QuestionOption } from '../QuestionRenderer';

interface TrueFalseQuestionProps {
  question: Question;
  answer?: Answer;
  onAnswerChange: (answer: Partial<Answer>) => void;
  readonly?: boolean;
  showFeedback?: boolean;
}

export default function TrueFalseQuestion({
  question,
  answer,
  onAnswerChange,
  readonly = false,
  showFeedback = false,
}: TrueFalseQuestionProps) {
  const t = useTranslations();

  const handleOptionSelect = (optionId: string) => {
    if (readonly) return;
    onAnswerChange({ selectedOptions: [optionId] });
  };

  const isOptionSelected = (optionId: string): boolean => {
    return answer?.selectedOptions?.includes(optionId) || false;
  };

  const getOptionFeedbackClass = (option: QuestionOption): string => {
    if (!showFeedback) return '';
    
    const isSelected = isOptionSelected(option.id);
    
    if (option.isCorrect && isSelected) {
      return 'border-green-500 bg-green-50'; // Correct and selected
    } else if (option.isCorrect && !isSelected) {
      return 'border-green-300 bg-green-25'; // Correct but not selected
    } else if (!option.isCorrect && isSelected) {
      return 'border-red-500 bg-red-50'; // Incorrect and selected
    }
    
    return 'border-gray-200'; // Default
  };

  const getOptionIcon = (option: QuestionOption) => {
    if (!showFeedback) return null;
    
    const isSelected = isOptionSelected(option.id);
    
    if (option.isCorrect) {
      return (
        <Icon 
          name="check-circle" 
          className={`w-5 h-5 ${isSelected ? 'text-green-600' : 'text-green-400'}`} 
        />
      );
    } else if (isSelected) {
      return <Icon name="x-circle" className="w-5 h-5 text-red-600" />;
    }
    
    return null;
  };

  // Default options if not provided
  const options = question.options || [
    { id: `${question.id}-true`, text: t('common.true'), isCorrect: false },
    { id: `${question.id}-false`, text: t('common.false'), isCorrect: true },
  ];

  if (options.length !== 2) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-600">{t('examination.trueFalseRequiresTwoOptions')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {options.map((option) => {
        const isSelected = isOptionSelected(option.id);
        const feedbackClass = getOptionFeedbackClass(option);
        
        return (
          <label
            key={option.id}
            className={`flex items-center gap-4 p-6 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
              readonly 
                ? 'cursor-default'
                : 'hover:bg-gray-50 hover:border-gray-300'
            } ${
              isSelected && !showFeedback
                ? 'border-blue-500 bg-blue-50'
                : feedbackClass || 'border-gray-200'
            }`}
          >
            {/* Radio Input */}
            <input
              type="radio"
              name={question.id}
              value={option.id}
              checked={isSelected}
              onChange={() => handleOptionSelect(option.id)}
              disabled={readonly}
              className="w-5 h-5 text-blue-600 border-gray-300 focus:ring-blue-500"
            />
            
            {/* Option Text */}
            <span className="text-lg font-medium text-gray-900 flex-1">
              {option.text}
            </span>
            
            {/* Feedback Icon */}
            <div className="flex items-center">
              {getOptionIcon(option)}
            </div>
          </label>
        );
      })}
      
      {/* Feedback Summary */}
      {showFeedback && (
        <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="text-sm">
            {answer?.selectedOptions?.length === 0 ? (
              <p className="text-orange-600 font-medium">{t('examination.noAnswerProvided')}</p>
            ) : (
              <>
                <p className="text-gray-700 mb-2">
                  <span className="font-medium">{t('examination.yourAnswer')}: </span>
                  {options.find(opt => isOptionSelected(opt.id))?.text}
                </p>
                <p className="text-gray-700">
                  <span className="font-medium">{t('examination.correctAnswer')}: </span>
                  {options.find(opt => opt.isCorrect)?.text}
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}