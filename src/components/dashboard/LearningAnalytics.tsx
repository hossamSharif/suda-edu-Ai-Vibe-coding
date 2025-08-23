'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';

interface LearningAnalyticsProps {
  stats: {
    currentStreak: number;
    longestStreak: number;
    totalStudyHours: number;
    coursesCompleted: number;
    coursesEnrolled: number;
    certificatesEarned: number;
    weeklyActivity: Array<{
      day: string;
      studyTime: number;
      active: boolean;
    }>;
    monthlyProgress: Array<{
      month: string;
      coursesCompleted: number;
      studyHours: number;
    }>;
    skillProgress: Array<{
      skill: string;
      level: number;
      maxLevel: number;
      color: string;
    }>;
  };
}

export default function LearningAnalytics({ stats }: LearningAnalyticsProps) {
  const t = useTranslations();

  const getStreakColor = (streak: number) => {
    if (streak >= 30) return 'text-purple-600';
    if (streak >= 14) return 'text-orange-600';
    if (streak >= 7) return 'text-yellow-600';
    if (streak >= 3) return 'text-green-600';
    return 'text-gray-600';
  };

  const getStreakIcon = (streak: number) => {
    if (streak >= 30) return 'award';
    if (streak >= 14) return 'star';
    if (streak >= 7) return 'flame';
    return 'check-circle';
  };

  const formatStudyTime = (minutes: number) => {
    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      if (remainingMinutes === 0) {
        return `${hours}س`;
      }
      return `${hours}س ${remainingMinutes}د`;
    }
    return `${minutes}د`;
  };

  const getCompletionPercentage = () => {
    if (stats.coursesEnrolled === 0) return 0;
    return Math.round((stats.coursesCompleted / stats.coursesEnrolled) * 100);
  };

  return (
    <div className="space-y-6">
      {/* Learning Streak Section */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          {t('dashboard.learningStreak')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Current Streak */}
          <div className="text-center p-6 bg-gradient-to-br from-orange-50 to-red-50 rounded-lg border border-orange-100">
            <div className="flex items-center justify-center mb-3">
              <div className={`p-3 rounded-full bg-white shadow-sm ${getStreakColor(stats.currentStreak)}`}>
                <Icon name={getStreakIcon(stats.currentStreak) as any} className="w-8 h-8" />
              </div>
            </div>
            <div className={`text-3xl font-bold mb-2 ${getStreakColor(stats.currentStreak)}`}>
              {stats.currentStreak}
            </div>
            <div className="text-sm text-gray-600">{t('dashboard.currentStreak')}</div>
            <div className="text-xs text-gray-500 mt-1">
              {stats.currentStreak > 0 ? t('dashboard.keepItUp') : t('dashboard.startToday')}
            </div>
          </div>

          {/* Longest Streak */}
          <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg border border-purple-100">
            <div className="flex items-center justify-center mb-3">
              <div className="p-3 rounded-full bg-white shadow-sm text-purple-600">
                <Icon name="award" className="w-8 h-8" />
              </div>
            </div>
            <div className="text-3xl font-bold text-purple-600 mb-2">
              {stats.longestStreak}
            </div>
            <div className="text-sm text-gray-600">{t('dashboard.longestStreak')}</div>
            <div className="text-xs text-gray-500 mt-1">
              {stats.longestStreak > stats.currentStreak 
                ? t('dashboard.canBeatThis')
                : stats.longestStreak === stats.currentStreak && stats.currentStreak > 0
                ? t('dashboard.personalBest')
                : ''
              }
            </div>
          </div>
        </div>

        {/* Weekly Activity */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">
            {t('dashboard.weeklyActivity')}
          </h3>
          <div className="flex gap-2">
            {stats.weeklyActivity.map((day, index) => (
              <div key={index} className="flex-1 text-center">
                <div className="text-xs text-gray-500 mb-2">{day.day}</div>
                <div
                  className={`h-12 rounded-md flex items-center justify-center text-xs font-medium ${
                    day.active
                      ? 'bg-green-100 text-green-800 border-2 border-green-300'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {day.active ? (
                    <div className="space-y-1">
                      <Icon name="check" className="w-4 h-4 mx-auto" />
                      <div>{formatStudyTime(day.studyTime)}</div>
                    </div>
                  ) : (
                    '−'
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Streak Milestones */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-900 mb-3">
            {t('dashboard.streakMilestones')}
          </h4>
          <div className="space-y-2">
            {[
              { days: 3, label: t('dashboard.milestone3'), icon: 'check-circle', color: 'text-green-600' },
              { days: 7, label: t('dashboard.milestone7'), icon: 'flame', color: 'text-yellow-600' },
              { days: 14, label: t('dashboard.milestone14'), icon: 'star', color: 'text-orange-600' },
              { days: 30, label: t('dashboard.milestone30'), icon: 'award', color: 'text-purple-600' },
            ].map((milestone) => (
              <div
                key={milestone.days}
                className={`flex items-center justify-between text-sm ${
                  stats.currentStreak >= milestone.days
                    ? 'text-gray-900'
                    : 'text-gray-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon 
                    name={milestone.icon as any} 
                    className={`w-4 h-4 ${
                      stats.currentStreak >= milestone.days 
                        ? milestone.color 
                        : 'text-gray-400'
                    }`} 
                  />
                  <span>{milestone.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  {stats.currentStreak >= milestone.days ? (
                    <Icon name="check" className="w-4 h-4 text-green-600" />
                  ) : (
                    <span className="text-xs">{milestone.days} {t('dashboard.days')}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Learning Progress Analytics */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          {t('dashboard.learningProgress')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Total Study Time */}
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-center mb-3">
              <Icon name="clock" className="w-6 h-6 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-blue-600 mb-1">
              {stats.totalStudyHours}
            </div>
            <div className="text-sm text-gray-600">{t('dashboard.totalStudyHours')}</div>
          </div>

          {/* Course Completion Rate */}
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="flex items-center justify-center mb-3">
              <Icon name="check-circle" className="w-6 h-6 text-green-600" />
            </div>
            <div className="text-2xl font-bold text-green-600 mb-1">
              {getCompletionPercentage()}%
            </div>
            <div className="text-sm text-gray-600">{t('dashboard.completionRate')}</div>
          </div>

          {/* Certificates Earned */}
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <div className="flex items-center justify-center mb-3">
              <Icon name="award" className="w-6 h-6 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-purple-600 mb-1">
              {stats.certificatesEarned}
            </div>
            <div className="text-sm text-gray-600">{t('dashboard.certificatesEarned')}</div>
          </div>
        </div>

        {/* Monthly Progress Chart */}
        <div className="mb-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {t('dashboard.monthlyProgress')}
          </h3>
          <div className="space-y-3">
            {stats.monthlyProgress.map((month, index) => (
              <div key={index} className="flex items-center gap-4">
                <div className="w-16 text-sm text-gray-600 font-medium">
                  {month.month}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-700">
                      {month.coursesCompleted} {t('dashboard.coursesCompleted')}
                    </span>
                    <span className="text-sm text-gray-500">
                      {month.studyHours} {t('dashboard.hours')}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min((month.studyHours / Math.max(...stats.monthlyProgress.map(m => m.studyHours))) * 100, 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Skill Progress */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {t('dashboard.skillProgress')}
          </h3>
          <div className="space-y-4">
            {stats.skillProgress.map((skill, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-gray-900">{skill.skill}</span>
                  <span className="text-sm text-gray-600">
                    {skill.level}/{skill.maxLevel}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all duration-300 ${skill.color}`}
                    style={{
                      width: `${(skill.level / skill.maxLevel) * 100}%`,
                    }}
                  />
                </div>
                <div className="mt-2 text-xs text-gray-500">
                  {Math.round((skill.level / skill.maxLevel) * 100)}% {t('dashboard.complete')}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Learning Recommendations */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          {t('dashboard.recommendations')}
        </h2>
        
        <div className="space-y-3">
          {stats.currentStreak === 0 && (
            <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <Icon name="flame" className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-blue-800 font-medium">
                  {t('dashboard.startStreakRecommendation')}
                </p>
                <p className="text-blue-600 text-sm">
                  {t('dashboard.startStreakDescription')}
                </p>
              </div>
            </div>
          )}

          {stats.currentStreak >= 3 && stats.currentStreak < 7 && (
            <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
              <Icon name="check-circle" className="w-5 h-5 text-green-600 mt-0.5" />
              <div>
                <p className="text-green-800 font-medium">
                  {t('dashboard.goodStreakRecommendation')}
                </p>
                <p className="text-green-600 text-sm">
                  {t('dashboard.goodStreakDescription')}
                </p>
              </div>
            </div>
          )}

          {getCompletionPercentage() < 30 && (
            <div className="flex items-start gap-3 p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <Icon name="book-open" className="w-5 h-5 text-orange-600 mt-0.5" />
              <div>
                <p className="text-orange-800 font-medium">
                  {t('dashboard.completeCoursesRecommendation')}
                </p>
                <p className="text-orange-600 text-sm">
                  {t('dashboard.completeCoursesDescription')}
                </p>
              </div>
            </div>
          )}

          {stats.totalStudyHours < 10 && (
            <div className="flex items-start gap-3 p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <Icon name="clock" className="w-5 h-5 text-purple-600 mt-0.5" />
              <div>
                <p className="text-purple-800 font-medium">
                  {t('dashboard.increaseStudyTimeRecommendation')}
                </p>
                <p className="text-purple-600 text-sm">
                  {t('dashboard.increaseStudyTimeDescription')}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}