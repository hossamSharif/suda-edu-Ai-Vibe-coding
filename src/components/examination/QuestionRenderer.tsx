'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import MultipleChoiceQuestion from './questions/MultipleChoiceQuestion';
import TrueFalseQuestion from './questions/TrueFalseQuestion';
import EssayQuestion from './questions/EssayQuestion';
import ShortAnswerQuestion from './questions/ShortAnswerQuestion';

export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY' | 'SHORT_ANSWER';

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect?: boolean; // Hidden from students during exam
}

export interface Question {
  id: string;
  type: QuestionType;
  questionText: string;
  explanation?: string;
  points: number;
  options?: QuestionOption[];
  required: boolean;
  order: number;
}

export interface Answer {
  questionId: string;
  answerText?: string;
  selectedOptions?: string[];
  lastAutoSaveAt?: Date;
}

interface QuestionRendererProps {
  question: Question;
  answer?: Answer;
  onAnswerChange: (questionId: string, answer: Partial<Answer>) => void;
  readonly?: boolean;
  showFeedback?: boolean;
  evaluatorComments?: string;
  pointsAwarded?: number;
}

export default function QuestionRenderer({
  question,
  answer,
  onAnswerChange,
  readonly = false,
  showFeedback = false,
  evaluatorComments,
  pointsAwarded,
}: QuestionRendererProps) {
  const t = useTranslations();

  const handleAnswerUpdate = (answerData: Partial<Answer>) => {
    if (readonly) return;
    onAnswerChange(question.id, answerData);
  };

  const renderQuestion = () => {
    switch (question.type) {
      case 'MULTIPLE_CHOICE':
        return (
          <MultipleChoiceQuestion
            question={question}
            answer={answer}
            onAnswerChange={handleAnswerUpdate}
            readonly={readonly}
            showFeedback={showFeedback}
          />
        );

      case 'TRUE_FALSE':
        return (
          <TrueFalseQuestion
            question={question}
            answer={answer}
            onAnswerChange={handleAnswerUpdate}
            readonly={readonly}
            showFeedback={showFeedback}
          />
        );

      case 'SHORT_ANSWER':
        return (
          <ShortAnswerQuestion
            question={question}
            answer={answer}
            onAnswerChange={handleAnswerUpdate}
            readonly={readonly}
            showFeedback={showFeedback}
          />
        );

      case 'ESSAY':
        return (
          <EssayQuestion
            question={question}
            answer={answer}
            onAnswerChange={handleAnswerUpdate}
            readonly={readonly}
            showFeedback={showFeedback}
          />
        );

      default:
        return (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600">{t('examination.unsupportedQuestionType')}</p>
          </div>
        );
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-8">
      {/* Question Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-gray-600">
            {t('examination.questionNumber', { number: question.order })}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-blue-600">
              {question.points} {t('examination.points')}
            </span>
            {showFeedback && pointsAwarded !== undefined && (
              <span className="text-sm font-medium text-green-600">
                ({pointsAwarded}/{question.points} {t('examination.awarded')})
              </span>
            )}
          </div>
        </div>
        
        <h2 className="text-xl font-semibold text-gray-900 mb-2 whitespace-pre-wrap">
          {question.questionText}
        </h2>
        
        {question.required && (
          <span className="text-sm text-red-600">* {t('common.required')}</span>
        )}

        {question.explanation && showFeedback && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="text-sm font-medium text-blue-800 mb-2">
              {t('examination.explanation')}
            </h4>
            <p className="text-sm text-blue-700">{question.explanation}</p>
          </div>
        )}
      </div>

      {/* Question Content */}
      <div className="mb-8">
        {renderQuestion()}
      </div>

      {/* Evaluator Feedback (shown only in feedback mode) */}
      {showFeedback && evaluatorComments && (
        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <h4 className="text-sm font-medium text-yellow-800 mb-2">
            {t('examination.evaluatorComments')}
          </h4>
          <p className="text-sm text-yellow-700">{evaluatorComments}</p>
        </div>
      )}
    </div>
  );
}