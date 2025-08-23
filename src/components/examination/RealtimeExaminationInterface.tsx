'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Clock, Save, Wifi, WifiOff, AlertTriangle, CheckCircle } from 'lucide-react';
import { useExaminationAutoSave, useEvaluationStatus } from '@/hooks/useRealtimeUpdates';
import { AutoSaveStatus, EvaluationStatus, RealtimeStatus } from '@/components/common/RealtimeStatus';
import { QuestionRenderer } from '@/components/examination/QuestionRenderer';

interface Question {
  id: string;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY' | 'SHORT_ANSWER';
  questionText: string;
  questionTextTranslations?: Record<string, string>;
  points: number;
  options?: Array<{ id: string; text: string; isCorrect?: boolean }>;
  allowPartialCredit?: boolean;
  evaluationRubric?: string;
  expectedKeywords?: any;
}

interface ExaminationSubmission {
  id: string;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
  startedAt: string;
  submittedAt?: string;
  timeSpent?: number;
}

interface Examination {
  id: string;
  title: string;
  titleTranslations?: Record<string, string>;
  description?: string;
  instructions?: string;
  timeLimit?: number; // in minutes
  questions: Question[];
}

interface RealtimeExaminationInterfaceProps {
  examination: Examination;
  submission: ExaminationSubmission;
  userId: string;
  onSubmit?: (answers: Record<string, any>) => void;
  className?: string;
}

export function RealtimeExaminationInterface({
  examination,
  submission,
  userId,
  onSubmit,
  className = ''
}: RealtimeExaminationInterfaceProps) {
  const t = useTranslations('examination');
  const router = useRouter();
  
  const [answers, setAnswers] = useState<Record<string, {
    answerText?: string;
    selectedOptions?: string[];
  }>>({});
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Real-time hooks
  const { lastSavedAt, saveStatus, indicateSaving } = useExaminationAutoSave(submission.id);
  const evaluationData = useEvaluationStatus(submission.id);
  
  // Mock auto-save functionality for now (will be enhanced with actual API calls)
  const isActive = submission.status === 'IN_PROGRESS';
  const isConnected = true; // Will be updated with real connection status

  // Timer logic
  useEffect(() => {
    if (!examination.timeLimit || submission.status !== 'IN_PROGRESS') return;

    const startTime = new Date(submission.startedAt).getTime();
    const timeLimit = examination.timeLimit * 60 * 1000; // Convert to milliseconds
    
    const updateTimer = () => {
      const now = Date.now();
      const elapsed = now - startTime;
      const remaining = Math.max(0, timeLimit - elapsed);
      
      setTimeRemaining(remaining);
      
      if (remaining === 0) {
        handleAutoSubmit();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    
    return () => clearInterval(interval);
  }, [examination.timeLimit, submission.startedAt, submission.status]);

  // Auto-submit when time runs out
  const handleAutoSubmit = useCallback(async () => {
    if (isSubmitting) return;
    
    console.log('⏰ Time limit reached, auto-submitting examination');
    await handleSubmit(true);
  }, [isSubmitting]);

  // Handle answer changes with auto-save
  const handleAnswerChange = useCallback((questionId: string, answerData: {
    answerText?: string;
    selectedOptions?: string[];
  }) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answerData
    }));

    // Trigger auto-save indication
    if (isActive) {
      indicateSaving();
      // TODO: Actually save the answer via tRPC
      console.log('🔄 Auto-saving answer for question:', questionId, answerData);
    }
  }, [isActive, indicateSaving]);

  // Submit examination
  const handleSubmit = async (isAutoSubmit = false) => {
    setIsSubmitting(true);

    try {
      // Submit the examination
      if (onSubmit) {
        onSubmit(answers);
      }

      console.log('✅ Examination submitted successfully');
      
    } catch (error) {
      console.error('❌ Error submitting examination:', error);
      alert('حدث خطأ أثناء تسليم الامتحان. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format time remaining
  const formatTime = (milliseconds: number) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const currentQuestion = examination.questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === examination.questions.length - 1;
  const answeredQuestions = Object.keys(answers).length;
  const totalQuestions = examination.questions.length;

  // Show real-time status update if status changed
  useEffect(() => {
    if (evaluationData && evaluationData.status !== submission.status) {
      console.log('📨 Examination status updated via realtime:', evaluationData);
      
      // Redirect if evaluation is complete
      if (evaluationData.status === 'EVALUATION_COMPLETE') {
        router.push(`/dashboard/examinations/${submission.id}/results`);
      }
    }
  }, [evaluationData, submission.status, submission.id, router]);

  return (
    <div className={`max-w-4xl mx-auto bg-white rounded-lg shadow-sm ${className}`} dir="rtl">
      {/* Header with real-time indicators */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{examination.title}</h1>
            <p className="text-gray-600 mt-1">{examination.description}</p>
          </div>
          
          <div className="flex items-center gap-3">
            <RealtimeStatus />
            <EvaluationStatus 
              status={evaluationData?.status || submission.status}
              evaluatedAt={evaluationData?.evaluatedAt}
              passed={evaluationData?.passed}
            />
          </div>
        </div>

        {/* Timer and progress */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {timeRemaining !== null && (
              <div className={`flex items-center gap-2 px-3 py-1 rounded-lg ${
                timeRemaining < 300000 ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'
              }`}>
                <Clock className="h-4 w-4" />
                <span className="font-medium">{formatTime(timeRemaining)}</span>
              </div>
            )}
            
            <div className="text-sm text-gray-600">
              السؤال {currentQuestionIndex + 1} من {totalQuestions}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isActive && (
              <div className="flex items-center gap-1 text-sm text-green-600">
                <Wifi className="h-4 w-4" />
                <span>حفظ تلقائي مفعل</span>
              </div>
            )}
            
            <div className="text-sm text-gray-500">
              تم الإجابة على {answeredQuestions} من {totalQuestions}
            </div>
          </div>
        </div>
      </div>

      {/* Question content */}
      <div className="p-6">
        {currentQuestion && (
          <div className="space-y-6">
            {/* Auto-save indicator */}
            <AutoSaveStatus
              saveStatus={saveStatus}
              lastSavedAt={lastSavedAt}
            />

            {/* Question */}
            <QuestionRenderer
              question={currentQuestion}
              answer={answers[currentQuestion.id]}
              onAnswerChange={(answerData) => handleAnswerChange(currentQuestion.id, answerData)}
              readonly={submission.status !== 'IN_PROGRESS'}
              showFeedback={false}
            />
          </div>
        )}
      </div>

      {/* Navigation and submit */}
      <div className="p-6 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <div className="flex gap-3">
            <button
              onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('previousQuestion')}
            </button>
            
            <button
              onClick={() => setCurrentQuestionIndex(prev => Math.min(examination.questions.length - 1, prev + 1))}
              disabled={isLastQuestion}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('nextQuestion')}
            </button>
          </div>

          {/* Submit section */}
          <div className="flex items-center gap-3">
            {/* Connection warning */}
            {!isConnected && (
              <div className="flex items-center gap-2 text-amber-600 text-sm">
                <WifiOff className="h-4 w-4" />
                <span>اتصال ضعيف - قد لا يتم حفظ الإجابات</span>
              </div>
            )}

            {/* Manual save indicator */}
            {isActive && (
              <div className="flex items-center gap-2 text-green-600 text-sm">
                <Save className="h-4 w-4" />
                <span>حفظ تلقائي مفعل</span>
              </div>
            )}

            {/* Submit button */}
            <button
              onClick={() => handleSubmit()}
              disabled={isSubmitting || submission.status !== 'IN_PROGRESS'}
              className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  جارٍ التسليم...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4" />
                  {t('submitExam')}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-4">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>التقدم في الامتحان</span>
            <span>{Math.round((answeredQuestions / totalQuestions) * 100)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(answeredQuestions / totalQuestions) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}