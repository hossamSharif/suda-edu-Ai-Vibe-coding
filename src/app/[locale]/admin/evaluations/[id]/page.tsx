'use client';

import React, { useState } from 'react';
import { 
  User, 
  Clock, 
  BookOpen, 
  Award, 
  MessageSquare, 
  Save, 
  Send, 
  ArrowLeft, 
  CheckCircle, 
  AlertTriangle,
  FileText,
  Star
} from 'lucide-react';
import Link from 'next/link';

// Mock data for individual evaluation - in real app this would come from tRPC
const mockSubmission = {
  id: 'sub_001',
  user: {
    id: 'user_001',
    name: 'أحمد محمد علي',
    email: 'ahmed@example.com',
    avatar: null,
  },
  examination: {
    id: 'exam_001',
    title: 'امتحان أساسيات البرمجة',
    titleTranslations: {
      ar: 'امتحان أساسيات البرمجة',
      en: 'Programming Fundamentals Exam'
    },
    passingScore: 70,
    timeLimit: 90,
    evaluationInstructions: 'يرجى التركيز على فهم المفاهيم الأساسية والتطبيق العملي للبرمجة. يُنصح بإعطاء درجات جزئية للإجابات التي تحتوي على بعض المفاهيم الصحيحة.',
    course: {
      id: 'course_001',
      title: 'أساسيات البرمجة بـ JavaScript',
      titleTranslations: {
        ar: 'أساسيات البرمجة بـ JavaScript',
        en: 'JavaScript Programming Fundamentals'
      },
      organization: {
        name: 'كلية الحاسوب والمعلومات',
        nameTranslations: {
          ar: 'كلية الحاسوب والمعلومات',
          en: 'College of Computer and Information'
        }
      }
    }
  },
  status: 'UNDER_EVALUATION',
  attemptNumber: 1,
  submittedAt: new Date('2024-01-15T10:30:00'),
  timeSpent: 5400, // 90 minutes in seconds
  evaluationPriority: 3,
  answers: [
    {
      id: 'answer_001',
      question: {
        id: 'q_001',
        type: 'MULTIPLE_CHOICE',
        questionText: 'ما هو الفرق الأساسي بين `let` و `var` في JavaScript؟',
        questionTextTranslations: {
          ar: 'ما هو الفرق الأساسي بين `let` و `var` في JavaScript؟',
          en: 'What is the main difference between `let` and `var` in JavaScript?'
        },
        points: 5,
        allowPartialCredit: true,
        options: [
          { id: 'opt_1', text: '`let` له نطاق الكتلة بينما `var` له نطاق الدالة', textTranslations: { ar: '`let` له نطاق الكتلة بينما `var` له نطاق الدالة', en: '`let` has block scope while `var` has function scope' }, isCorrect: true },
          { id: 'opt_2', text: '`var` أحدث من `let`', textTranslations: { ar: '`var` أحدث من `let`', en: '`var` is newer than `let`' }, isCorrect: false },
          { id: 'opt_3', text: 'لا يوجد فرق بينهما', textTranslations: { ar: 'لا يوجد فرق بينهما', en: 'There is no difference between them' }, isCorrect: false },
          { id: 'opt_4', text: '`let` يُستخدم للنصوص فقط', textTranslations: { ar: '`let` يُستخدم للنصوص فقط', en: '`let` is only used for strings' }, isCorrect: false }
        ],
        evaluationRubric: 'إجابة صحيحة كاملة: 5 نقاط. فهم جزئي للنطاق: 2-3 نقاط.'
      },
      answerText: null,
      selectedOptions: ['opt_1'],
      pointsAwarded: null,
      evaluatorComments: '',
      isCorrect: null,
    },
    {
      id: 'answer_002',
      question: {
        id: 'q_002',
        type: 'ESSAY',
        questionText: 'اشرح مفهوم "الإغلاق" (Closure) في JavaScript مع مثال عملي.',
        questionTextTranslations: {
          ar: 'اشرح مفهوم "الإغلاق" (Closure) في JavaScript مع مثال عملي.',
          en: 'Explain the concept of "Closure" in JavaScript with a practical example.'
        },
        points: 10,
        allowPartialCredit: true,
        evaluationRubric: 'التعريف الصحيح: 3 نقاط، مثال عملي: 4 نقاط، شرح الاستخدام: 3 نقاط.',
        expectedKeywords: ['closure', 'lexical scope', 'inner function', 'outer function', 'variable access']
      },
      answerText: 'الإغلاق (Closure) هو عندما تتمكن دالة داخلية من الوصول إلى متغيرات الدالة الخارجية حتى بعد انتهاء تنفيذ الدالة الخارجية.\n\nمثال:\nfunction outerFunction(x) {\n  return function innerFunction(y) {\n    return x + y;\n  };\n}\n\nconst addFive = outerFunction(5);\nconsole.log(addFive(3)); // النتيجة 8\n\nفي هذا المثال، innerFunction تحتفظ بالوصول إلى متغير x من outerFunction.',
      selectedOptions: null,
      pointsAwarded: null,
      evaluatorComments: '',
      isCorrect: null,
    },
    {
      id: 'answer_003',
      question: {
        id: 'q_003',
        type: 'SHORT_ANSWER',
        questionText: 'ما هو الغرض من استخدام `async/await` في JavaScript؟',
        questionTextTranslations: {
          ar: 'ما هو الغرض من استخدام `async/await` في JavaScript؟',
          en: 'What is the purpose of using `async/await` in JavaScript?'
        },
        points: 6,
        allowPartialCredit: true,
        evaluationRubric: 'ذكر البرمجة غير المتزامنة: 2 نقطة، تبسيط Promises: 2 نقطة، مثال أو توضيح: 2 نقطة.',
        expectedKeywords: ['asynchronous', 'promises', 'await', 'async', 'non-blocking']
      },
      answerText: 'async/await يستخدم للتعامل مع العمليات غير المتزامنة في JavaScript بطريقة أكثر وضوحاً وأسهل في القراءة من Promises. يجعل الكود يبدو وكأنه متزامن ولكنه في الواقع غير متزامن.',
      selectedOptions: null,
      pointsAwarded: null,
      evaluatorComments: '',
      isCorrect: null,
    },
    {
      id: 'answer_004',
      question: {
        id: 'q_004',
        type: 'TRUE_FALSE',
        questionText: 'في JavaScript، يمكن تغيير قيمة متغير مُعرَّف بـ `const` بعد إنشائه.',
        questionTextTranslations: {
          ar: 'في JavaScript، يمكن تغيير قيمة متغير مُعرَّف بـ `const` بعد إنشائه.',
          en: 'In JavaScript, the value of a variable defined with `const` can be changed after creation.'
        },
        points: 3,
        allowPartialCredit: false,
        options: [
          { id: 'true', text: 'صحيح', textTranslations: { ar: 'صحيح', en: 'True' }, isCorrect: false },
          { id: 'false', text: 'خطأ', textTranslations: { ar: 'خطأ', en: 'False' }, isCorrect: true }
        ],
        evaluationRubric: 'إجابة صحيحة: 3 نقاط، إجابة خاطئة: 0 نقاط.'
      },
      answerText: null,
      selectedOptions: ['false'],
      pointsAwarded: null,
      evaluatorComments: '',
      isCorrect: null,
    }
  ]
};

interface EvaluationPageProps {
  params: Promise<{
    locale: string;
    id: string;
  }>;
}

function EvaluationPage({ params }: EvaluationPageProps) {
  const [submission] = useState(mockSubmission);
  const [answers, setAnswers] = useState(mockSubmission.answers);
  const [overallFeedback, setOverallFeedback] = useState('');
  const [improvementSuggestions, setImprovementSuggestions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  const handleAnswerEvaluation = (answerId: string, field: string, value: any) => {
    setAnswers(prev => prev.map(answer => 
      answer.id === answerId 
        ? { ...answer, [field]: value }
        : answer
    ));
  };

  const handleAutoScore = (answerId: string) => {
    const answer = answers.find(a => a.id === answerId);
    if (!answer) return;

    if (answer.question.type === 'MULTIPLE_CHOICE' || answer.question.type === 'TRUE_FALSE') {
      const selectedOptions = answer.selectedOptions || [];
      const correctOptions = answer.question.options?.filter(opt => opt.isCorrect).map(opt => opt.id) || [];
      
      const isCorrect = selectedOptions.length === correctOptions.length && 
                       selectedOptions.every(opt => correctOptions.includes(opt));
      
      const pointsAwarded = isCorrect ? answer.question.points : 0;
      
      handleAnswerEvaluation(answerId, 'pointsAwarded', pointsAwarded);
      handleAnswerEvaluation(answerId, 'isCorrect', isCorrect);
      handleAnswerEvaluation(answerId, 'evaluatorComments', isCorrect ? 'إجابة صحيحة' : 'إجابة غير صحيحة');
    }
  };

  const calculateTotalPoints = () => {
    const totalPossible = answers.reduce((sum, answer) => sum + answer.question.points, 0);
    const totalAwarded = answers.reduce((sum, answer) => sum + (answer.pointsAwarded || 0), 0);
    const percentage = totalPossible > 0 ? (totalAwarded / totalPossible) * 100 : 0;
    
    return { totalPossible, totalAwarded, percentage };
  };

  const handleCompleteEvaluation = async () => {
    setIsSubmitting(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // In real app: api.evaluation.completeEvaluation.mutate()
    console.log('Evaluation completed', {
      submissionId: submission.id,
      answers: answers.map(a => ({
        id: a.id,
        pointsAwarded: a.pointsAwarded,
        evaluatorComments: a.evaluatorComments,
        isCorrect: a.isCorrect
      })),
      overallFeedback,
      improvementSuggestions
    });
    
    setIsSubmitting(false);
    // Redirect to evaluation queue
    window.location.href = '/admin/evaluations';
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}س ${minutes}د`;
    return `${minutes}د`;
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const { totalPossible, totalAwarded, percentage } = calculateTotalPoints();
  const currentAnswer = answers[currentQuestionIndex];

  return (
    <div className="min-h-screen bg-gray-50 rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link 
                href="/admin/evaluations"
                className="flex items-center text-blue-600 hover:text-blue-800"
              >
                <ArrowLeft className="h-5 w-5 ml-2" />
                العودة إلى قائمة الانتظار
              </Link>
            </div>
            <div className="flex items-center gap-4">
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                percentage >= submission.examination.passingScore 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {percentage.toFixed(1)}% ({totalAwarded}/{totalPossible})
              </div>
              <button
                onClick={handleCompleteEvaluation}
                disabled={isSubmitting || answers.some(a => a.pointsAwarded === null)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Clock className="h-4 w-4 animate-spin" />
                    جارٍ الإرسال...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    إنهاء التصحيح
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Student Info */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <User className="h-5 w-5 ml-2" />
                معلومات الطالب
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">الاسم</p>
                  <p className="font-medium">{submission.user.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">البريد الإلكتروني</p>
                  <p className="font-medium">{submission.user.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">رقم المحاولة</p>
                  <p className="font-medium">المحاولة {submission.attemptNumber}</p>
                </div>
              </div>
            </div>

            {/* Exam Info */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <BookOpen className="h-5 w-5 ml-2" />
                معلومات الامتحان
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">عنوان الامتحان</p>
                  <p className="font-medium">{submission.examination.title}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">المقرر</p>
                  <p className="font-medium">{submission.examination.course.title}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">درجة النجاح</p>
                  <p className="font-medium">{submission.examination.passingScore}%</p>
                </div>
              </div>
            </div>

            {/* Submission Info */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <Clock className="h-5 w-5 ml-2" />
                معلومات الإرسال
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">تاريخ الإرسال</p>
                  <p className="font-medium">{formatDate(submission.submittedAt)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">الوقت المستغرق</p>
                  <p className="font-medium">{formatTime(submission.timeSpent)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">الأولوية</p>
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star 
                        key={i} 
                        className={`h-4 w-4 ${i < submission.evaluationPriority ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Evaluation Instructions */}
        {submission.examination.evaluationInstructions && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
            <h3 className="text-lg font-medium text-blue-900 mb-2 flex items-center">
              <FileText className="h-5 w-5 ml-2" />
              تعليمات التصحيح
            </h3>
            <p className="text-blue-800">{submission.examination.evaluationInstructions}</p>
          </div>
        )}

        {/* Question Navigation */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              السؤال {currentQuestionIndex + 1} من {answers.length}
            </h3>
            <div className="flex gap-2">
              {answers.map((answer, index) => (
                <button
                  key={answer.id}
                  onClick={() => setCurrentQuestionIndex(index)}
                  className={`w-8 h-8 rounded-full text-sm font-medium ${
                    index === currentQuestionIndex
                      ? 'bg-blue-600 text-white'
                      : answer.pointsAwarded !== null
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              السابق
            </button>
            <button
              onClick={() => setCurrentQuestionIndex(Math.min(answers.length - 1, currentQuestionIndex + 1))}
              disabled={currentQuestionIndex === answers.length - 1}
              className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              التالي
            </button>
          </div>
        </div>

        {/* Current Question Evaluation */}
        {currentAnswer && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Question & Student Answer */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">
                    السؤال ({currentAnswer.question.points} نقاط)
                  </h3>
                  <span className={`px-2 py-1 rounded text-sm font-medium ${
                    currentAnswer.question.type === 'MULTIPLE_CHOICE' ? 'bg-blue-100 text-blue-800' :
                    currentAnswer.question.type === 'TRUE_FALSE' ? 'bg-green-100 text-green-800' :
                    currentAnswer.question.type === 'ESSAY' ? 'bg-purple-100 text-purple-800' :
                    'bg-orange-100 text-orange-800'
                  }`}>
                    {currentAnswer.question.type === 'MULTIPLE_CHOICE' ? 'اختيار متعدد' :
                     currentAnswer.question.type === 'TRUE_FALSE' ? 'صح أم خطأ' :
                     currentAnswer.question.type === 'ESSAY' ? 'مقالي' : 'إجابة قصيرة'}
                  </span>
                </div>

                <div className="prose prose-sm max-w-none mb-6">
                  <p className="text-gray-900 font-medium">{currentAnswer.question.questionText}</p>
                </div>

                {/* Question Options for MC/TF */}
                {(currentAnswer.question.type === 'MULTIPLE_CHOICE' || currentAnswer.question.type === 'TRUE_FALSE') && currentAnswer.question.options && (
                  <div className="space-y-2 mb-6">
                    {currentAnswer.question.options.map((option) => (
                      <div 
                        key={option.id}
                        className={`p-3 rounded-lg border-2 ${
                          currentAnswer.selectedOptions?.includes(option.id)
                            ? option.isCorrect
                              ? 'border-green-500 bg-green-50'
                              : 'border-red-500 bg-red-50'
                            : option.isCorrect
                            ? 'border-green-300 bg-green-25'
                            : 'border-gray-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`${
                            currentAnswer.selectedOptions?.includes(option.id) ? 'font-medium' : ''
                          }`}>
                            {option.text}
                          </span>
                          <div className="flex gap-2">
                            {currentAnswer.selectedOptions?.includes(option.id) && (
                              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                مُختار
                              </span>
                            )}
                            {option.isCorrect && (
                              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                                إجابة صحيحة
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Student Text Answer */}
                {currentAnswer.answerText && (
                  <div className="mb-6">
                    <h4 className="font-medium text-gray-900 mb-2">إجابة الطالب:</h4>
                    <div className="bg-gray-50 border rounded-lg p-4">
                      <p className="whitespace-pre-wrap text-gray-900">{currentAnswer.answerText}</p>
                    </div>
                  </div>
                )}

                {/* Evaluation Rubric */}
                {currentAnswer.question.evaluationRubric && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <h4 className="font-medium text-yellow-900 mb-2">معايير التصحيح:</h4>
                    <p className="text-yellow-800 text-sm">{currentAnswer.question.evaluationRubric}</p>
                  </div>
                )}

                {/* Expected Keywords */}
                {currentAnswer.question.expectedKeywords && currentAnswer.question.expectedKeywords.length > 0 && (
                  <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 mb-2">الكلمات المفتاحية المتوقعة:</h4>
                    <div className="flex flex-wrap gap-2">
                      {currentAnswer.question.expectedKeywords.map((keyword, index) => (
                        <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Evaluation Panel */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-6 flex items-center">
                <Award className="h-5 w-5 ml-2" />
                تقييم الإجابة
              </h3>

              {/* Auto-scoring for MC/TF */}
              {(currentAnswer.question.type === 'MULTIPLE_CHOICE' || currentAnswer.question.type === 'TRUE_FALSE') && (
                <div className="mb-6">
                  <button
                    onClick={() => handleAutoScore(currentAnswer.id)}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    <CheckCircle className="h-4 w-4" />
                    تصحيح تلقائي
                  </button>
                </div>
              )}

              {/* Points Input */}
              <div className="mb-6">
                <label htmlFor="points" className="block text-sm font-medium text-gray-700 mb-2">
                  النقاط الممنوحة (من {currentAnswer.question.points})
                </label>
                <input
                  type="number"
                  id="points"
                  min="0"
                  max={currentAnswer.question.points}
                  step="0.5"
                  value={currentAnswer.pointsAwarded || ''}
                  onChange={(e) => handleAnswerEvaluation(currentAnswer.id, 'pointsAwarded', parseFloat(e.target.value) || 0)}
                  className="block w-full border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  placeholder="أدخل النقاط..."
                />
              </div>

              {/* Correctness Toggle for simple questions */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  تقييم الصحة
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name={`correct_${currentAnswer.id}`}
                      checked={currentAnswer.isCorrect === true}
                      onChange={() => handleAnswerEvaluation(currentAnswer.id, 'isCorrect', true)}
                      className="ml-2 text-green-600 focus:ring-green-500"
                    />
                    صحيح
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name={`correct_${currentAnswer.id}`}
                      checked={currentAnswer.isCorrect === false}
                      onChange={() => handleAnswerEvaluation(currentAnswer.id, 'isCorrect', false)}
                      className="ml-2 text-red-600 focus:ring-red-500"
                    />
                    خطأ
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name={`correct_${currentAnswer.id}`}
                      checked={currentAnswer.isCorrect === null}
                      onChange={() => handleAnswerEvaluation(currentAnswer.id, 'isCorrect', null)}
                      className="ml-2 text-gray-600 focus:ring-gray-500"
                    />
                    جزئي
                  </label>
                </div>
              </div>

              {/* Comments */}
              <div className="mb-6">
                <label htmlFor="comments" className="block text-sm font-medium text-gray-700 mb-2">
                  تعليقات المصحح
                </label>
                <textarea
                  id="comments"
                  rows={4}
                  value={currentAnswer.evaluatorComments}
                  onChange={(e) => handleAnswerEvaluation(currentAnswer.id, 'evaluatorComments', e.target.value)}
                  className="block w-full border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 resize-none"
                  placeholder="أضف تعليقات للطالب حول هذه الإجابة..."
                />
              </div>

              {/* Quick Actions */}
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    handleAnswerEvaluation(currentAnswer.id, 'pointsAwarded', currentAnswer.question.points);
                    handleAnswerEvaluation(currentAnswer.id, 'isCorrect', true);
                    handleAnswerEvaluation(currentAnswer.id, 'evaluatorComments', 'إجابة ممتازة!');
                  }}
                  className="px-3 py-2 bg-green-100 text-green-800 rounded-md hover:bg-green-200 text-sm"
                >
                  ممتاز
                </button>
                <button
                  onClick={() => {
                    handleAnswerEvaluation(currentAnswer.id, 'pointsAwarded', Math.round(currentAnswer.question.points * 0.7));
                    handleAnswerEvaluation(currentAnswer.id, 'isCorrect', null);
                    handleAnswerEvaluation(currentAnswer.id, 'evaluatorComments', 'إجابة جيدة مع ملاحظات.');
                  }}
                  className="px-3 py-2 bg-yellow-100 text-yellow-800 rounded-md hover:bg-yellow-200 text-sm"
                >
                  جيد
                </button>
                <button
                  onClick={() => {
                    handleAnswerEvaluation(currentAnswer.id, 'pointsAwarded', 0);
                    handleAnswerEvaluation(currentAnswer.id, 'isCorrect', false);
                    handleAnswerEvaluation(currentAnswer.id, 'evaluatorComments', 'يحتاج إلى مراجعة المفهوم.');
                  }}
                  className="px-3 py-2 bg-red-100 text-red-800 rounded-md hover:bg-red-200 text-sm"
                >
                  ضعيف
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Overall Feedback */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <MessageSquare className="h-5 w-5 ml-2" />
              التقييم العام
            </h3>
            <textarea
              rows={6}
              value={overallFeedback}
              onChange={(e) => setOverallFeedback(e.target.value)}
              className="block w-full border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 resize-none"
              placeholder="أضف تقييماً عاماً لأداء الطالب في هذا الامتحان..."
            />
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <AlertTriangle className="h-5 w-5 ml-2" />
              اقتراحات التحسين
            </h3>
            <textarea
              rows={6}
              value={improvementSuggestions}
              onChange={(e) => setImprovementSuggestions(e.target.value)}
              className="block w-full border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 resize-none"
              placeholder="اقترح مجالات التحسين والمراجعة للطالب..."
            />
          </div>
        </div>

        {/* Progress Summary */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">ملخص التقييم</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <p className="text-sm text-gray-600">المجموع الكلي</p>
              <p className="text-2xl font-bold text-gray-900">{totalAwarded}/{totalPossible}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">النسبة المئوية</p>
              <p className="text-2xl font-bold text-gray-900">{percentage.toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">النتيجة</p>
              <p className={`text-2xl font-bold ${
                percentage >= submission.examination.passingScore ? 'text-green-600' : 'text-red-600'
              }`}>
                {percentage >= submission.examination.passingScore ? 'نجح' : 'راسب'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">الأسئلة المُقيَّمة</p>
              <p className="text-2xl font-bold text-gray-900">
                {answers.filter(a => a.pointsAwarded !== null).length}/{answers.length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EvaluationPage;