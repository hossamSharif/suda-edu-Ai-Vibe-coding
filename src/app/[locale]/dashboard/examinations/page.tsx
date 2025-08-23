'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import ExaminationStatusIndicator, { ExaminationStatus } from '@/components/examination/ExaminationStatusIndicator';

// Mock examination data
interface ExaminationRecord {
  id: string;
  courseId: string;
  courseName: string;
  examinationTitle: string;
  attemptNumber: number;
  status: ExaminationStatus;
  startedAt: Date;
  submittedAt?: Date;
  evaluatedAt?: Date;
  timeSpent?: number;
  totalQuestions: number;
  answeredQuestions: number;
  totalPoints: number;
  obtainedPoints?: number;
  percentage?: number;
  passed?: boolean;
  passingScore: number;
}

const mockExaminations: ExaminationRecord[] = [
  {
    id: 'exam-sub-1',
    courseId: 'course-1',
    courseName: 'أساسيات البرمجة بلغة Python',
    examinationTitle: 'اختبار أساسيات البرمجة بلغة Python',
    attemptNumber: 2,
    status: 'EVALUATION_COMPLETE',
    startedAt: new Date('2024-01-15T10:00:00'),
    submittedAt: new Date('2024-01-15T11:15:00'),
    evaluatedAt: new Date('2024-01-16T14:30:00'),
    timeSpent: 4500,
    totalQuestions: 5,
    answeredQuestions: 5,
    totalPoints: 41,
    obtainedPoints: 35,
    percentage: 85,
    passed: true,
    passingScore: 70,
  },
  {
    id: 'exam-sub-2',
    courseId: 'course-2',
    courseName: 'تصميم واجهات المستخدم',
    examinationTitle: 'اختبار مبادئ التصميم',
    attemptNumber: 1,
    status: 'UNDER_EVALUATION',
    startedAt: new Date('2024-01-18T09:30:00'),
    submittedAt: new Date('2024-01-18T10:45:00'),
    timeSpent: 4500,
    totalQuestions: 4,
    answeredQuestions: 4,
    totalPoints: 32,
    passingScore: 75,
  },
  {
    id: 'exam-sub-3',
    courseId: 'course-1',
    courseName: 'أساسيات البرمجة بلغة Python',
    examinationTitle: 'اختبار أساسيات البرمجة بلغة Python',
    attemptNumber: 1,
    status: 'EVALUATION_COMPLETE',
    startedAt: new Date('2024-01-10T14:00:00'),
    submittedAt: new Date('2024-01-10T15:30:00'),
    evaluatedAt: new Date('2024-01-11T16:00:00'),
    timeSpent: 5400,
    totalQuestions: 5,
    answeredQuestions: 4,
    totalPoints: 41,
    obtainedPoints: 25,
    percentage: 61,
    passed: false,
    passingScore: 70,
  },
  {
    id: 'exam-sub-4',
    courseId: 'course-3',
    courseName: 'إدارة المشاريع الرقمية',
    examinationTitle: 'اختبار مناهج إدارة المشاريع',
    attemptNumber: 1,
    status: 'SUBMITTED',
    startedAt: new Date('2024-01-20T11:00:00'),
    submittedAt: new Date('2024-01-20T12:15:00'),
    timeSpent: 4500,
    totalQuestions: 6,
    answeredQuestions: 6,
    totalPoints: 48,
    passingScore: 70,
  },
];

export default function ExaminationsPage() {
  const params = useParams();
  const locale = (params?.locale as string) || 'ar';
  const t = useTranslations();

  const [selectedFilter, setSelectedFilter] = useState<'all' | ExaminationStatus>('all');
  const [selectedCourse, setSelectedCourse] = useState<string>('all');

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours} ${t('examination.hours')} ${minutes} ${t('examination.minutes')}`;
    }
    return `${minutes} ${t('examination.minutes')}`;
  };

  const getStatusBadge = (status: ExaminationStatus, passed?: boolean) => {
    const badges = {
      'IN_PROGRESS': 'bg-blue-100 text-blue-800 border-blue-200',
      'SUBMITTED': 'bg-green-100 text-green-800 border-green-200',
      'UNDER_EVALUATION': 'bg-orange-100 text-orange-800 border-orange-200',
      'EVALUATION_COMPLETE': passed === true 
        ? 'bg-green-100 text-green-800 border-green-200'
        : passed === false 
        ? 'bg-red-100 text-red-800 border-red-200'
        : 'bg-gray-100 text-gray-800 border-gray-200',
    };

    const labels = {
      'IN_PROGRESS': t('exam.inProgress'),
      'SUBMITTED': t('exam.submitted'),
      'UNDER_EVALUATION': t('exam.underEvaluation'),
      'EVALUATION_COMPLETE': passed === true 
        ? t('exam.passed')
        : passed === false 
        ? t('exam.failed')
        : t('exam.evaluationComplete'),
    };

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${badges[status]}`}>
        {labels[status]}
      </span>
    );
  };

  // Filter examinations based on selected filters
  const filteredExaminations = mockExaminations.filter(exam => {
    const statusMatch = selectedFilter === 'all' || exam.status === selectedFilter;
    const courseMatch = selectedCourse === 'all' || exam.courseId === selectedCourse;
    return statusMatch && courseMatch;
  });

  // Get unique courses for filter
  const uniqueCourses = Array.from(new Set(mockExaminations.map(exam => ({
    id: exam.courseId,
    name: exam.courseName
  }))));

  // Statistics
  const stats = {
    total: mockExaminations.length,
    completed: mockExaminations.filter(e => e.status === 'EVALUATION_COMPLETE').length,
    passed: mockExaminations.filter(e => e.passed === true).length,
    underEvaluation: mockExaminations.filter(e => e.status === 'UNDER_EVALUATION').length,
    averageScore: mockExaminations
      .filter(e => e.percentage !== undefined)
      .reduce((acc, e) => acc + (e.percentage || 0), 0) / 
      mockExaminations.filter(e => e.percentage !== undefined).length,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <Link
                href={`/${locale}/dashboard`}
                className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium mb-2"
              >
                <Icon name="arrow-right" className="w-4 h-4 ml-2" />
{t('examination.backToDashboard')}
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">
                {t('examination.myExaminations')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('examination.comprehensiveResults')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Icon name="clipboard-list" className="w-6 h-6 text-blue-600" />
              </div>
              <div className="mr-4">
                <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
                <div className="text-sm text-gray-600">{t('examination.totalExaminations')}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <Icon name="check-circle" className="w-6 h-6 text-green-600" />
              </div>
              <div className="mr-4">
                <div className="text-2xl font-bold text-gray-900">{stats.passed}</div>
                <div className="text-sm text-gray-600">{t('examination.passedExaminations')}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-orange-100 rounded-lg">
                <Icon name="clock" className="w-6 h-6 text-orange-600" />
              </div>
              <div className="mr-4">
                <div className="text-2xl font-bold text-gray-900">{stats.underEvaluation}</div>
                <div className="text-sm text-gray-600">{t('examination.underEvaluationCount')}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Icon name="star" className="w-6 h-6 text-purple-600" />
              </div>
              <div className="mr-4">
                <div className="text-2xl font-bold text-gray-900">
                  {isNaN(stats.averageScore) ? '−' : Math.round(stats.averageScore)}%
                </div>
                <div className="text-sm text-gray-600">{t('examination.averageScore')}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('examination.filterResults')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('examination.examStatus')}
              </label>
              <select
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">{t('examination.allStatuses')}</option>
                <option value="SUBMITTED">{t('examination.submitted')}</option>
                <option value="UNDER_EVALUATION">{t('examination.underEvaluation')}</option>
                <option value="EVALUATION_COMPLETE">{t('examination.evaluationComplete')}</option>
              </select>
            </div>

            {/* Course Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('examination.course')}
              </label>
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">{t('examination.allCourses')}</option>
                {uniqueCourses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Examinations List */}
        <div className="bg-white rounded-lg shadow-sm">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              {t('examination.allExaminations')} ({filteredExaminations.length})
            </h2>
          </div>

          <div className="divide-y divide-gray-200">
            {filteredExaminations.map((exam) => (
              <div key={exam.id} className="p-6 hover:bg-gray-50 transition-colors duration-150">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-medium text-gray-900">
                        {exam.examinationTitle}
                      </h3>
                      {getStatusBadge(exam.status, exam.passed)}
                    </div>
                    
                    <p className="text-gray-600 mb-3">{exam.courseName}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">{t('examination.attemptNumber')}:</span>
                        <span className="font-medium mr-2">#{exam.attemptNumber}</span>
                      </div>
                      
                      <div>
                        <span className="text-gray-500">{t('examination.questionsAnswered')}:</span>
                        <span className="font-medium mr-2">
                          {exam.answeredQuestions}/{exam.totalQuestions}
                        </span>
                      </div>
                      
                      {exam.timeSpent && (
                        <div>
                          <span className="text-gray-500">{t('examination.timeSpent')}:</span>
                          <span className="font-medium mr-2">
                            {formatDuration(exam.timeSpent)}
                          </span>
                        </div>
                      )}
                      
                      {exam.percentage !== undefined && (
                        <div>
                          <span className="text-gray-500">{t('examination.results')}:</span>
                          <span className={`font-medium mr-2 ${
                            exam.passed === true 
                              ? 'text-green-600' 
                              : exam.passed === false 
                              ? 'text-red-600' 
                              : 'text-gray-900'
                          }`}>
                            {exam.percentage}% ({exam.obtainedPoints}/{exam.totalPoints})
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Timeline */}
                    <div className="mt-4">
                      <ExaminationStatusIndicator
                        status={exam.status}
                        submittedAt={exam.submittedAt}
                        evaluatedAt={exam.evaluatedAt}
                        size="sm"
                        showProgress={true}
                      />
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
                      <span>{t('examination.startedOn')}: {exam.startedAt.toLocaleDateString('ar-SA')}</span>
                      {exam.submittedAt && (
                        <>
                          <span>•</span>
                          <span>{t('examination.submittedOn')}: {exam.submittedAt.toLocaleDateString('ar-SA')}</span>
                        </>
                      )}
                      {exam.evaluatedAt && (
                        <>
                          <span>•</span>
                          <span>{t('examination.evaluatedOn')}: {exam.evaluatedAt.toLocaleDateString('ar-SA')}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 mr-4">
                    {exam.status !== 'IN_PROGRESS' && (
                      <Link
                        href={`/${locale}/dashboard/examinations/${exam.id}`}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                      >
                        <Icon name="eye" className="w-4 h-4" />
{t('examination.viewDetails')}
                      </Link>
                    )}
                    
                    {exam.status === 'EVALUATION_COMPLETE' && exam.passed && (
                      <button className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200">
                        <Icon name="download" className="w-4 h-4" />
{t('examination.downloadCertificate')}
                      </button>
                    )}

                    <Link
                      href={`/${locale}/courses/${exam.courseId}`}
                      className="flex items-center gap-2 border border-gray-300 hover:border-gray-400 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                    >
                      <Icon name="book-open" className="w-4 h-4" />
{t('examination.course')}
                    </Link>
                  </div>
                </div>
              </div>
            ))}

            {filteredExaminations.length === 0 && (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Icon name="clipboard-list" className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {t('examination.noExaminationsFound')}
                </h3>
                <p className="text-gray-600 mb-4">
                  {t('examination.noExaminationsDescription')}
                </p>
                <Link
                  href={`/${locale}/courses`}
                  className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200"
                >
                  <Icon name="book-open" className="w-4 h-4" />
{t('examination.browseCourses')}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}