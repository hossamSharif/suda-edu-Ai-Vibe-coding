'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';
import type { Question, Answer, QuestionOption } from '../QuestionRenderer';

interface MultipleChoiceQuestionProps {
  question: Question;
  answer?: Answer;
  onAnswerChange: (answer: Partial<Answer>) => void;
  readonly?: boolean;
  showFeedback?: boolean;
  allowMultipleSelections?: boolean;
}

export default function MultipleChoiceQuestion({
  question,
  answer,
  onAnswerChange,
  readonly = false,
  showFeedback = false,
  allowMultipleSelections = false,
}: MultipleChoiceQuestionProps) {
  const t = useTranslations();

  const handleOptionSelect = (optionId: string) => {
    if (readonly) return;

    if (allowMultipleSelections) {
      const currentSelections = answer?.selectedOptions || [];
      const isSelected = currentSelections.includes(optionId);
      
      const updatedSelections = isSelected
        ? currentSelections.filter(id => id !== optionId)
        : [...currentSelections, optionId];
      
      onAnswerChange({ selectedOptions: updatedSelections });
    } else {
      // Single selection
      onAnswerChange({ selectedOptions: [optionId] });
    }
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

  if (!question.options || question.options.length === 0) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-600">{t('examination.noOptionsAvailable')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {question.options.map((option) => {
        const isSelected = isOptionSelected(option.id);
        const feedbackClass = getOptionFeedbackClass(option);
        
        return (
          <label
            key={option.id}
            className={`flex items-start gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
              readonly 
                ? 'cursor-default'
                : 'hover:bg-gray-50 hover:border-gray-300'
            } ${
              isSelected && !showFeedback
                ? 'border-blue-500 bg-blue-50'
                : feedbackClass || 'border-gray-200'
            }`}
          >
            <div className="flex items-center gap-3 flex-1">
              {/* Radio/Checkbox Input */}
              <input
                type={allowMultipleSelections ? 'checkbox' : 'radio'}
                name={allowMultipleSelections ? undefined : question.id}
                value={option.id}
                checked={isSelected}
                onChange={() => handleOptionSelect(option.id)}
                disabled={readonly}
                className={`mt-1 ${
                  allowMultipleSelections 
                    ? 'rounded' 
                    : 'rounded-full'
                } border-gray-300 text-blue-600 focus:ring-blue-500`}
              />
              
              {/* Option Text */}
              <span className="text-gray-900 flex-1">{option.text}</span>
              
              {/* Feedback Icon */}
              {getOptionIcon(option)}
            </div>
          </label>
        );
      })}
      
      {/* Instructions for multiple selections */}
      {allowMultipleSelections && !readonly && (
        <p className="text-sm text-gray-600 mt-2">
          {t('examination.selectMultipleOptions')}
        </p>
      )}
      
      {/* Feedback Summary */}
      {showFeedback && (
        <div className="mt-4 text-sm text-gray-600">
          {answer?.selectedOptions?.length === 0 ? (
            <p className="text-orange-600">{t('examination.noAnswerProvided')}</p>
          ) : (
            <p>
              {t('examination.selectedOptions')}: {answer?.selectedOptions?.length || 0}
            </p>
          )}
        </div>
      )}
    </div>
  );
}