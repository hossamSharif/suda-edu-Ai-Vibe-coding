'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import QuestionRenderer, { Question, Answer } from '@/components/examination/QuestionRenderer';
import ExaminationStatusIndicator from '@/components/examination/ExaminationStatusIndicator';

// Using imported types from QuestionRenderer

interface ExaminationSubmission {
  id: string;
  examinationId: string;
  userId: string;
  attemptNumber: number;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
  startedAt: Date;
  submittedAt?: Date;
  timeSpent?: number;
  answers: Answer[];
}

// Mock examination data
const mockExamination = {
  id: 'exam-1',
  title: 'اختبار أساسيات البرمجة بلغة Python',
  description: 'اختبار شامل لقياس فهمك لأساسيات البرمجة ولغة Python',
  instructions: 'اقرأ كل سؤال بعناية واختر الإجابة الصحيحة. يتم حفظ إجاباتك تلقائياً كل 30 ثانية.',
  timeLimit: 3600, // 60 minutes in seconds
  passingScore: 70,
  maxAttempts: 3,
  isRandomized: false,
};

const mockQuestions: Question[] = [
  {
    id: 'q1',
    type: 'MULTIPLE_CHOICE',
    questionText: 'ما هو الناتج من تنفيذ الكود التالي؟\n\nprint(type(10))',
    points: 5,
    options: [
      { id: 'q1-a', text: '<class \'int\'>', isCorrect: true },
      { id: 'q1-b', text: '<class \'str\'>', isCorrect: false },
      { id: 'q1-c', text: '<class \'float\'>', isCorrect: false },
      { id: 'q1-d', text: 'int', isCorrect: false },
    ],
    required: true,
    order: 1,
  },
  {
    id: 'q2',
    type: 'TRUE_FALSE',
    questionText: 'في لغة Python، المتغيرات تحتاج إلى إعلان نوع البيانات قبل الاستخدام.',
    points: 3,
    options: [
      { id: 'q2-true', text: 'صحيح', isCorrect: false },
      { id: 'q2-false', text: 'خطأ', isCorrect: true },
    ],
    required: true,
    order: 2,
  },
  {
    id: 'q3',
    type: 'SHORT_ANSWER',
    questionText: 'اكتب كود Python لطباعة الأرقام من 1 إلى 5 باستخدام حلقة for.',
    points: 10,
    required: true,
    order: 3,
  },
  {
    id: 'q4',
    type: 'ESSAY',
    questionText: 'اشرح الفرق بين المتغيرات المحلية والمتغيرات العامة في Python مع إعطاء أمثلة.',
    points: 15,
    required: true,
    order: 4,
  },
  {
    id: 'q5',
    type: 'MULTIPLE_CHOICE',
    questionText: 'أي من العبارات التالية صحيحة حول القوائم (Lists) في Python؟',
    points: 8,
    options: [
      { id: 'q5-a', text: 'القوائم غير قابلة للتغيير (immutable)', isCorrect: false },
      { id: 'q5-b', text: 'القوائم يمكن أن تحتوي على أنواع بيانات مختلفة', isCorrect: true },
      { id: 'q5-c', text: 'القوائم تبدأ بالرقم 1', isCorrect: false },
      { id: 'q5-d', text: 'لا يمكن حذف عناصر من القوائم', isCorrect: false },
    ],
    required: true,
    order: 5,
  },
];

interface ExamPageProps {}

export default function ExamPage({}: ExamPageProps) {
  const params = useParams();
  const courseId = params?.id as string;
  const locale = (params?.locale as string) || 'ar';
  const t = useTranslations();

  const [submission, setSubmission] = useState<ExaminationSubmission | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(mockExamination.timeLimit);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false);
  const [examStarted, setExamStarted] = useState(false);

  // Initialize or load existing submission
  useEffect(() => {
    const savedSubmission = localStorage.getItem(`exam-submission-${mockExamination.id}`);
    if (savedSubmission) {
      const parsed = JSON.parse(savedSubmission);
      setSubmission(parsed);
      setExamStarted(true);
      
      // Restore answers
      const answersMap: Record<string, Answer> = {};
      parsed.answers.forEach((answer: Answer) => {
        answersMap[answer.questionId] = answer;
      });
      setAnswers(answersMap);
      
      // Calculate remaining time
      const elapsed = Math.floor((new Date().getTime() - new Date(parsed.startedAt).getTime()) / 1000);
      setTimeRemaining(Math.max(0, mockExamination.timeLimit - elapsed));
    }
  }, []);

  // Auto-save functionality
  const autoSave = useCallback(async () => {
    if (!submission) return;

    setAutoSaveStatus('saving');
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const updatedAnswers = Object.values(answers).map(answer => ({
        ...answer,
        lastAutoSaveAt: new Date(),
      }));
      
      const updatedSubmission = {
        ...submission,
        answers: updatedAnswers,
      };
      
      localStorage.setItem(`exam-submission-${mockExamination.id}`, JSON.stringify(updatedSubmission));
      setSubmission(updatedSubmission);
      setAutoSaveStatus('saved');
    } catch (error) {
      console.error('Auto-save failed:', error);
      setAutoSaveStatus('error');
    }
  }, [submission, answers]);

  // Auto-save every 30 seconds
  useEffect(() => {
    if (!examStarted) return;

    const interval = setInterval(autoSave, 30000);
    return () => clearInterval(interval);
  }, [examStarted, autoSave]);

  // Timer countdown
  useEffect(() => {
    if (!examStarted || timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          // Time's up - auto submit
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [examStarted, timeRemaining]);

  const startExam = () => {
    const newSubmission: ExaminationSubmission = {
      id: `submission-${Date.now()}`,
      examinationId: mockExamination.id,
      userId: 'current-user-id',
      attemptNumber: 1,
      status: 'IN_PROGRESS',
      startedAt: new Date(),
      answers: [],
    };
    
    setSubmission(newSubmission);
    setExamStarted(true);
    localStorage.setItem(`exam-submission-${mockExamination.id}`, JSON.stringify(newSubmission));
  };

  const updateAnswer = (questionId: string, answerData: Partial<Answer>) => {
    const updatedAnswer: Answer = {
      ...answers[questionId],
      questionId,
      ...answerData,
    };
    
    setAnswers(prev => ({
      ...prev,
      [questionId]: updatedAnswer,
    }));
  };

  const handleSubmitExam = async () => {
    if (!submission) return;

    const finalAnswers = Object.values(answers);
    const updatedSubmission = {
      ...submission,
      status: 'SUBMITTED' as const,
      submittedAt: new Date(),
      timeSpent: mockExamination.timeLimit - timeRemaining,
      answers: finalAnswers,
    };

    localStorage.setItem(`exam-submission-${mockExamination.id}`, JSON.stringify(updatedSubmission));
    setSubmission(updatedSubmission);
    setShowSubmitConfirmation(false);
    
    // Redirect to results page or show confirmation
    alert('تم تسليم الاختبار بنجاح! سيتم تقييمه من قبل المدرسين وستحصل على النتائج قريباً.');
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getAnsweredQuestionsCount = (): number => {
    return Object.keys(answers).filter(questionId => {
      const answer = answers[questionId];
      return answer.answerText || (answer.selectedOptions && answer.selectedOptions.length > 0);
    }).length;
  };

  const currentQuestion = mockQuestions[currentQuestionIndex];
  const currentAnswer = answers[currentQuestion?.id];

  // Pre-exam screen
  if (!examStarted) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="text-center mb-8">
              <Link
                href={`/${locale}/courses/${courseId}`}
                className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium mb-4"
              >
                <Icon name="arrow-right" className="w-4 h-4 ml-2" />
                العودة للدورة
              </Link>
              
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {mockExamination.title}
              </h1>
              <p className="text-lg text-gray-600">{mockExamination.description}</p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
              <h2 className="text-lg font-semibold text-yellow-800 mb-3">تعليمات الاختبار</h2>
              <p className="text-yellow-700 mb-4">{mockExamination.instructions}</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div className="bg-white p-3 rounded border">
                  <div className="font-medium text-gray-900">الوقت المحدد</div>
                  <div className="text-gray-600">{formatTime(mockExamination.timeLimit)}</div>
                </div>
                <div className="bg-white p-3 rounded border">
                  <div className="font-medium text-gray-900">عدد الأسئلة</div>
                  <div className="text-gray-600">{mockQuestions.length} سؤال</div>
                </div>
                <div className="bg-white p-3 rounded border">
                  <div className="font-medium text-gray-900">درجة النجاح</div>
                  <div className="text-gray-600">{mockExamination.passingScore}%</div>
                </div>
                <div className="bg-white p-3 rounded border">
                  <div className="font-medium text-gray-900">المحاولات المسموحة</div>
                  <div className="text-gray-600">{mockExamination.maxAttempts} محاولات</div>
                </div>
              </div>
            </div>

            <div className="text-center">
              <button
                onClick={startExam}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-lg text-lg font-semibold transition-colors duration-200"
              >
                بدء الاختبار
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Submitted screen
  if (submission?.status === 'SUBMITTED') {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Icon name="check" className="w-8 h-8 text-green-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {t('exam.examSubmitted')}
              </h1>
              <p className="text-lg text-gray-600">
                {t('examination.statusDescriptions.submitted')}
              </p>
            </div>

            {/* Status Indicator */}
            <div className="mb-8">
              <ExaminationStatusIndicator
                status="SUBMITTED"
                submittedAt={submission.submittedAt}
                size="md"
                showProgress={true}
              />
            </div>

            {/* Submission Details */}
            <div className="bg-gray-50 rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {t('examination.attemptDetails')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-medium text-gray-900">{t('examination.submittedOn')}</div>
                  <div className="text-gray-600">
                    {submission.submittedAt?.toLocaleString('ar-SA')}
                  </div>
                </div>
                <div>
                  <div className="font-medium text-gray-900">{t('examination.timeSpent')}</div>
                  <div className="text-gray-600">
                    {formatTime(submission.timeSpent || 0)}
                  </div>
                </div>
                <div>
                  <div className="font-medium text-gray-900">{t('examination.questionsAnswered')}</div>
                  <div className="text-gray-600">
                    {getAnsweredQuestionsCount()}/{mockQuestions.length}
                  </div>
                </div>
                <div>
                  <div className="font-medium text-gray-900">{t('examination.attemptNumber')}</div>
                  <div className="text-gray-600">
                    #{submission.attemptNumber}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href={`/${locale}/dashboard`}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 text-center"
              >
                {t('navigation.dashboard')}
              </Link>
              <Link
                href={`/${locale}/courses/${courseId}`}
                className="border border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-800 px-6 py-3 rounded-lg font-medium transition-colors duration-200 text-center"
              >
                {t('examination.backToCourse')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Exam interface
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">{mockExamination.title}</h1>
              <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                <span>السؤال {currentQuestionIndex + 1} من {mockQuestions.length}</span>
                <span>تم الإجابة على {getAnsweredQuestionsCount()} أسئلة</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Auto-save Status */}
              <div className="flex items-center gap-2">
                {autoSaveStatus === 'saving' && (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span className="text-sm text-blue-600">جاري الحفظ...</span>
                  </>
                )}
                {autoSaveStatus === 'saved' && (
                  <>
                    <Icon name="check" className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">تم الحفظ</span>
                  </>
                )}
                {autoSaveStatus === 'error' && (
                  <>
                    <Icon name="x" className="w-4 h-4 text-red-600" />
                    <span className="text-sm text-red-600">خطأ في الحفظ</span>
                  </>
                )}
              </div>

              {/* Timer */}
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                timeRemaining <= 300 ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
              }`}>
                <Icon name="clock" className="w-4 h-4" />
                <span className="font-medium">{formatTime(timeRemaining)}</span>
              </div>

              {/* Submit Button */}
              <button
                onClick={() => setShowSubmitConfirmation(true)}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200"
              >
                تسليم الاختبار
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Question Navigation */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">الأسئلة</h2>
              <div className="grid grid-cols-5 lg:grid-cols-1 gap-2">
                {mockQuestions.map((question, index) => {
                  const hasAnswer = answers[question.id]?.answerText || 
                                  (answers[question.id]?.selectedOptions && answers[question.id]?.selectedOptions!.length > 0);
                  
                  return (
                    <button
                      key={question.id}
                      onClick={() => setCurrentQuestionIndex(index)}
                      className={`p-3 rounded-lg border-2 text-sm font-medium transition-colors duration-200 ${
                        currentQuestionIndex === index
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : hasAnswer
                          ? 'border-green-200 bg-green-50 text-green-700'
                          : 'border-gray-200 hover:border-gray-300 text-gray-700'
                      }`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Question Content */}
          <div className="lg:col-span-3">
            <QuestionRenderer
              question={currentQuestion}
              answer={currentAnswer}
              onAnswerChange={updateAnswer}
              readonly={false}
              showFeedback={false}
            />
            
            {/* Navigation Buttons */}
            <div className="mt-6 flex items-center justify-between bg-white rounded-lg shadow-sm p-4">
              <button
                onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                disabled={currentQuestionIndex === 0}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Icon name="chevron-right" className="w-4 h-4" />
                السؤال السابق
              </button>

              <span className="text-sm text-gray-500">
                {currentQuestionIndex + 1} / {mockQuestions.length}
              </span>

              <button
                onClick={() => setCurrentQuestionIndex(Math.min(mockQuestions.length - 1, currentQuestionIndex + 1))}
                disabled={currentQuestionIndex === mockQuestions.length - 1}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                السؤال التالي
                <Icon name="chevron-left" className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">تأكيد تسليم الاختبار</h3>
            <p className="text-gray-600 mb-6">
              هل أنت متأكد من تسليم الاختبار؟ لن تتمكن من تعديل إجاباتك بعد التسليم.
            </p>
            <p className="text-sm text-gray-500 mb-6">
              تم الإجابة على {getAnsweredQuestionsCount()} من {mockQuestions.length} أسئلة
            </p>
            
            <div className="flex gap-4">
              <button
                onClick={() => setShowSubmitConfirmation(false)}
                className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                إلغاء
              </button>
              <button
                onClick={handleSubmitExam}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors duration-200"
              >
                تسليم الاختبار
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}