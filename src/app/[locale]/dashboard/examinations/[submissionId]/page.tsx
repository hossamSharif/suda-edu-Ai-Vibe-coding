'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import ExaminationStatusIndicator, { ExaminationStatus } from '@/components/examination/ExaminationStatusIndicator';

// Mock examination submission data with question-by-question details
const mockSubmission = {
  id: 'sub-123',
  examinationId: 'exam-1',
  userId: 'user-1',
  courseId: 'course-1',
  courseName: 'أساسيات البرمجة بلغة Python',
  examinationTitle: 'اختبار أساسيات البرمجة بلغة Python',
  attemptNumber: 1,
  status: 'EVALUATION_COMPLETE' as ExaminationStatus,
  startedAt: new Date('2024-01-15T10:00:00'),
  submittedAt: new Date('2024-01-15T11:15:00'),
  evaluatedAt: new Date('2024-01-16T14:30:00'),
  timeSpent: 4500, // 75 minutes in seconds
  totalQuestions: 5,
  answeredQuestions: 5,
  totalPoints: 41,
  obtainedPoints: 35,
  percentage: 85,
  passed: true,
  passingScore: 70,
  overallFeedback: 'أداء ممتاز في معظم أجزاء الامتحان. تظهر فهماً جيداً لأساسيات البرمجة وقدرة على التطبيق العملي. استمر في التطوير لتحقيق نتائج أفضل.',
  improvementSuggestions: 'ركز على تطوير مهارات التعامل مع الحلقات والبيانات المعقدة. راجع المفاهيم المتعلقة بالدوال واستخداماتها المتقدمة.',
  questions: [
    {
      id: 'q1',
      type: 'MULTIPLE_CHOICE',
      questionText: 'ما هي الطريقة الصحيحة لتعريف متغير في Python؟',
      totalPoints: 8,
      obtainedPoints: 8,
      studentAnswer: ['option-2'],
      correctAnswer: ['option-2'],
      isCorrect: true,
      evaluatorComments: 'إجابة صحيحة ومتقنة.',
      options: [
        { id: 'option-1', text: 'var name = "value"' },
        { id: 'option-2', text: 'name = "value"' },
        { id: 'option-3', text: 'string name = "value"' },
        { id: 'option-4', text: 'define name = "value"' }
      ]
    },
    {
      id: 'q2',
      type: 'TRUE_FALSE',
      questionText: 'Python هي لغة برمجة مترجمة (compiled language)؟',
      totalPoints: 6,
      obtainedPoints: 6,
      studentAnswer: 'false',
      correctAnswer: 'false',
      isCorrect: true,
      evaluatorComments: 'إجابة صحيحة. Python هي لغة مفسرة (interpreted).'
    },
    {
      id: 'q3',
      type: 'SHORT_ANSWER',
      questionText: 'اذكر ثلاثة أنواع من البيانات الأساسية في Python.',
      totalPoints: 9,
      obtainedPoints: 7,
      studentAnswer: 'int, string, boolean',
      isCorrect: true,
      evaluatorComments: 'إجابة جيدة، لكن المصطلح الصحيح هو "str" بدلاً من "string".'
    },
    {
      id: 'q4',
      type: 'ESSAY',
      questionText: 'اشرح مفهوم الحلقات (Loops) في Python مع إعطاء مثال عملي.',
      totalPoints: 10,
      obtainedPoints: 8,
      studentAnswer: 'الحلقات في Python تستخدم لتكرار عمليات معينة. مثال: for i in range(5): print(i) - هذا سيطبع الأرقام من 0 إلى 4.',
      isCorrect: true,
      evaluatorComments: 'شرح جيد مع مثال صحيح، لكن يمكن إضافة المزيد من التفاصيل حول أنواع الحلقات المختلفة.'
    },
    {
      id: 'q5',
      type: 'MULTIPLE_CHOICE',
      questionText: 'أي من هذه الكلمات محجوزة (reserved words) في Python؟',
      totalPoints: 8,
      obtainedPoints: 6,
      studentAnswer: ['option-1', 'option-2'],
      correctAnswer: ['option-1', 'option-2', 'option-3'],
      isCorrect: false,
      evaluatorComments: 'إجابة جزئية صحيحة، لكن فاتك "return" وهي أيضاً كلمة محجوزة.',
      options: [
        { id: 'option-1', text: 'if' },
        { id: 'option-2', text: 'else' },
        { id: 'option-3', text: 'return' },
        { id: 'option-4', text: 'variable' }
      ]
    }
  ]
};

interface ExaminationResultsPageProps {}

export default function ExaminationResultsPage({}: ExaminationResultsPageProps) {
  const params = useParams();
  const submissionId = params?.submissionId as string;
  const locale = (params?.locale as string) || 'ar';
  const t = useTranslations();

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours} ${t('examination.hours')} ${minutes} ${t('examination.minutes')}`;
    }
    return `${minutes} ${t('examination.minutes')}`;
  };

  const getStatusBadge = (status: ExaminationStatus) => {
    const badges = {
      'IN_PROGRESS': 'bg-blue-100 text-blue-800 border-blue-200',
      'SUBMITTED': 'bg-green-100 text-green-800 border-green-200',
      'UNDER_EVALUATION': 'bg-orange-100 text-orange-800 border-orange-200',
      'EVALUATION_COMPLETE': 'bg-green-100 text-green-800 border-green-200',
    };

    const labels = {
      'IN_PROGRESS': t('exam.inProgress'),
      'SUBMITTED': t('exam.submitted'),
      'UNDER_EVALUATION': t('exam.underEvaluation'),
      'EVALUATION_COMPLETE': t('exam.evaluationComplete'),
    };

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${badges[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
            <Link href={`/${locale}/dashboard`} className="hover:text-gray-800">
              {t('navigation.dashboard')}
            </Link>
            <Icon name="chevron-left" className="w-4 h-4" />
            <Link href={`/${locale}/dashboard/examinations`} className="hover:text-gray-800">
              {t('examination.myExaminations')}
            </Link>
            <Icon name="chevron-left" className="w-4 h-4" />
            <span className="text-gray-400">{t('examination.results')}</span>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {mockSubmission.examinationTitle}
              </h1>
              <p className="text-lg text-gray-600 mt-1">
                {mockSubmission.courseName}
              </p>
            </div>
            {getStatusBadge(mockSubmission.status)}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Status and Progress */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">
                {t('examination.examinationStatus')}
              </h2>
              
              <ExaminationStatusIndicator
                status={mockSubmission.status}
                submittedAt={mockSubmission.submittedAt}
                evaluatedAt={mockSubmission.evaluatedAt}
                size="md"
                showProgress={true}
              />
            </div>

            {/* Results Section (shown only if evaluation is complete) */}
            {mockSubmission.status === 'EVALUATION_COMPLETE' && (
              <>
                <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-6">
                    {t('examination.results')}
                  </h2>

                  <div className="grid grid-cols-2 gap-6 mb-6">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {mockSubmission.obtainedPoints}/{mockSubmission.totalPoints}
                      </div>
                      <div className="text-sm text-gray-600">{t('examination.pointsScored')}</div>
                    </div>
                    
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {mockSubmission.percentage}%
                      </div>
                      <div className="text-sm text-gray-600">{t('examination.finalPercentage')}</div>
                    </div>
                  </div>

                  {mockSubmission.passed !== null && (
                    <div className={`text-center p-4 rounded-lg ${
                      mockSubmission.passed 
                        ? 'bg-green-100 border-2 border-green-300' 
                        : 'bg-red-100 border-2 border-red-300'
                    }`}>
                      <div className={`text-lg font-semibold ${
                        mockSubmission.passed ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {mockSubmission.passed ? t('exam.passed') : t('exam.failed')}
                      </div>
                      <div className={`text-sm ${
                        mockSubmission.passed ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {mockSubmission.passed 
                          ? t('examination.congratulationsPassed')
                          : t('examination.examFailed')
                        }
                      </div>
                    </div>
                  )}

                  {mockSubmission.overallFeedback && (
                    <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                      <h3 className="font-semibold text-gray-900 mb-2">
                        {t('examination.evaluatorFeedback')}
                      </h3>
                      <p className="text-gray-700">{mockSubmission.overallFeedback}</p>
                    </div>
                  )}

                  {mockSubmission.improvementSuggestions && (
                    <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-2">
                        {t('examination.improvementSuggestions')}
                      </h3>
                      <p className="text-blue-700">{mockSubmission.improvementSuggestions}</p>
                    </div>
                  )}
                </div>

                {/* Question-by-Question Results */}
                <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-6">
                    تفاصيل الأسئلة والإجابات
                  </h2>

                  <div className="space-y-6">
                    {mockSubmission.questions?.map((question, index) => (
                      <div 
                        key={question.id} 
                        className={`border-2 rounded-lg p-6 ${
                          question.isCorrect 
                            ? 'border-green-200 bg-green-50' 
                            : 'border-red-200 bg-red-50'
                        }`}
                      >
                        {/* Question Header */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <span className="flex items-center justify-center w-8 h-8 bg-gray-100 text-gray-700 rounded-full text-sm font-medium">
                              {index + 1}
                            </span>
                            <h3 className="text-lg font-medium text-gray-900">
                              السؤال {index + 1}
                            </h3>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                              question.isCorrect 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {question.isCorrect ? 'صحيح' : 'خطأ'}
                            </div>
                            <span className="text-sm text-gray-600">
                              {question.obtainedPoints}/{question.totalPoints} نقاط
                            </span>
                          </div>
                        </div>

                        {/* Question Text */}
                        <div className="mb-4">
                          <p className="text-gray-900 font-medium leading-relaxed">
                            {question.questionText}
                          </p>
                        </div>

                        {/* Question Type Specific Display */}
                        {question.type === 'MULTIPLE_CHOICE' && question.options && (
                          <div className="mb-4">
                            <h4 className="text-sm font-medium text-gray-700 mb-2">الخيارات المتاحة:</h4>
                            <div className="space-y-2">
                              {question.options.map((option) => {
                                const isStudentChoice = Array.isArray(question.studentAnswer) 
                                  ? question.studentAnswer.includes(option.id)
                                  : question.studentAnswer === option.id;
                                const isCorrectChoice = Array.isArray(question.correctAnswer)
                                  ? question.correctAnswer.includes(option.id)
                                  : question.correctAnswer === option.id;
                                
                                return (
                                  <div 
                                    key={option.id} 
                                    className={`p-3 rounded-lg border-2 ${
                                      isCorrectChoice 
                                        ? 'border-green-300 bg-green-50' 
                                        : isStudentChoice && !isCorrectChoice
                                        ? 'border-red-300 bg-red-50'
                                        : 'border-gray-200 bg-gray-50'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2">
                                      {isStudentChoice && (
                                        <Icon name="user" className="w-4 h-4 text-blue-600" title="اختيارك" />
                                      )}
                                      {isCorrectChoice && (
                                        <Icon name="check" className="w-4 h-4 text-green-600" title="الإجابة الصحيحة" />
                                      )}
                                      <span className={`${
                                        isCorrectChoice 
                                          ? 'text-green-800 font-medium' 
                                          : isStudentChoice && !isCorrectChoice
                                          ? 'text-red-800'
                                          : 'text-gray-700'
                                      }`}>
                                        {option.text}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {question.type === 'TRUE_FALSE' && (
                          <div className="mb-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className={`p-3 rounded-lg border-2 text-center ${
                                question.studentAnswer === 'true'
                                  ? question.correctAnswer === 'true'
                                    ? 'border-green-300 bg-green-50 text-green-800'
                                    : 'border-red-300 bg-red-50 text-red-800'
                                  : 'border-gray-200 bg-gray-50 text-gray-700'
                              }`}>
                                <div className="flex items-center justify-center gap-2">
                                  {question.studentAnswer === 'true' && (
                                    <Icon name="user" className="w-4 h-4 text-blue-600" />
                                  )}
                                  {question.correctAnswer === 'true' && (
                                    <Icon name="check" className="w-4 h-4 text-green-600" />
                                  )}
                                  صحيح
                                </div>
                              </div>
                              <div className={`p-3 rounded-lg border-2 text-center ${
                                question.studentAnswer === 'false'
                                  ? question.correctAnswer === 'false'
                                    ? 'border-green-300 bg-green-50 text-green-800'
                                    : 'border-red-300 bg-red-50 text-red-800'
                                  : 'border-gray-200 bg-gray-50 text-gray-700'
                              }`}>
                                <div className="flex items-center justify-center gap-2">
                                  {question.studentAnswer === 'false' && (
                                    <Icon name="user" className="w-4 h-4 text-blue-600" />
                                  )}
                                  {question.correctAnswer === 'false' && (
                                    <Icon name="check" className="w-4 h-4 text-green-600" />
                                  )}
                                  خطأ
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {(question.type === 'SHORT_ANSWER' || question.type === 'ESSAY') && (
                          <div className="mb-4">
                            <h4 className="text-sm font-medium text-gray-700 mb-2">إجابتك:</h4>
                            <div className="p-4 bg-white border-2 border-gray-200 rounded-lg">
                              <p className="text-gray-900 leading-relaxed whitespace-pre-wrap">
                                {question.studentAnswer}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Evaluator Comments */}
                        {question.evaluatorComments && (
                          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <div className="flex items-start gap-2">
                              <Icon name="message-circle" className="w-5 h-5 text-blue-600 mt-0.5" />
                              <div>
                                <h4 className="font-medium text-blue-900 mb-1">تعليقات المقيم:</h4>
                                <p className="text-blue-800 text-sm leading-relaxed">
                                  {question.evaluatorComments}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Next Steps */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                {t('examination.nextSteps')}
              </h2>

              <div className="space-y-3">
                {mockSubmission.status === 'SUBMITTED' && (
                  <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <Icon name="clock" className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <p className="text-blue-800 font-medium">
                        {t('examination.waitForEvaluation')}
                      </p>
                      <p className="text-blue-600 text-sm">
                        {t('examination.evaluationTimeframe')}
                      </p>
                    </div>
                  </div>
                )}

                {mockSubmission.status === 'UNDER_EVALUATION' && (
                  <div className="flex items-start gap-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                    <Icon name="user-check" className="w-5 h-5 text-orange-600 mt-0.5" />
                    <div>
                      <p className="text-orange-800 font-medium">
                        {t('examination.evaluationInProgress')}
                      </p>
                      <p className="text-orange-600 text-sm">
                        {t('examination.evaluationInProgressDescription')}
                      </p>
                    </div>
                  </div>
                )}

                {mockSubmission.status === 'EVALUATION_COMPLETE' && mockSubmission.passed && (
                  <div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <Icon name="award" className="w-5 h-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="text-green-800 font-medium">
                        {t('examination.certificateReady')}
                      </p>
                      <p className="text-green-600 text-sm">
                        {t('examination.downloadCertificate')}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                  <Icon name="book-open" className="w-5 h-5 text-gray-600 mt-0.5" />
                  <div>
                    <p className="text-gray-800 font-medium">
                      {t('examination.continueLearning')}
                    </p>
                    <p className="text-gray-600 text-sm">
                      {t('examination.exploreCourses')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {t('examination.attemptDetails')}
              </h3>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('examination.attemptNumber')}</span>
                  <span className="font-medium">#{mockSubmission.attemptNumber}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('examination.questionsAnswered')}</span>
                  <span className="font-medium">
                    {mockSubmission.answeredQuestions}/{mockSubmission.totalQuestions}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('examination.timeSpent')}</span>
                  <span className="font-medium">{formatDuration(mockSubmission.timeSpent)}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('examination.submittedAt')}</span>
                  <span className="font-medium">
                    {mockSubmission.submittedAt?.toLocaleDateString('ar-SA')}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {t('common.actions')}
              </h3>

              <div className="space-y-3">
                <Link
                  href={`/${locale}/courses/${mockSubmission.courseId}`}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200 text-center block"
                >
                  {t('examination.backToCourse')}
                </Link>

                {mockSubmission.status === 'EVALUATION_COMPLETE' && mockSubmission.passed && (
                  <button className="w-full bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200">
                    {t('examination.downloadCertificate')}
                  </button>
                )}

                <Link
                  href={`/${locale}/dashboard/examinations`}
                  className="w-full border border-gray-300 hover:border-gray-400 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors duration-200 text-center block"
                >
                  {t('examination.allExaminations')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}