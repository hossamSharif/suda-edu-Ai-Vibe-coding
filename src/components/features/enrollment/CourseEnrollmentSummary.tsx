'use client';

import React from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';

interface Course {
  id: string;
  titleAr: string;
  titleEn: string;
  price: number;
  originalPrice?: number;
  currency: string;
  thumbnailUrl: string;
  duration: number;
  instructorName: string;
  organization: {
    name: string;
    logo: string;
  };
  certificate: boolean;
  hasExam: boolean;
  accessDuration: string;
  features: string[];
}

interface CourseEnrollmentSummaryProps {
  course: Course;
  locale: string;
}

export function CourseEnrollmentSummary({ course, locale }: CourseEnrollmentSummaryProps) {
  const t = useTranslations();
  
  const courseTitle = locale === 'ar' ? course.titleAr : course.titleEn;
  
  const formatPrice = (price: number) => {
    if (price === 0) return t('courses.free');
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: course.currency,
      minimumFractionDigits: 0,
    }).format(price);
  };

  const getSavingAmount = () => {
    if (!course.originalPrice || course.originalPrice <= course.price) return 0;
    return course.originalPrice - course.price;
  };

  const getSavingPercentage = () => {
    if (!course.originalPrice || course.originalPrice <= course.price) return 0;
    return Math.round(((course.originalPrice - course.price) / course.originalPrice) * 100);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-6">
        {t('enrollment.courseSummary')}
      </h2>

      {/* Course Header */}
      <div className="flex gap-4 mb-6">
        <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex-shrink-0 overflow-hidden">
          {course.thumbnailUrl ? (
            <Image
              src={course.thumbnailUrl}
              alt={courseTitle}
              width={80}
              height={80}
              className="object-cover w-full h-full"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <Icon name="book-open" className="w-8 h-8 text-white opacity-80" />
            </div>
          )}
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 mb-2">
            {courseTitle}
          </h3>
          <p className="text-sm text-gray-600 mb-1">
            {t('course.instructor')}: {course.instructorName}
          </p>
          <p className="text-sm text-gray-600">
            {course.organization.name}
          </p>
        </div>
      </div>

      {/* Pricing */}
      <div className="border-t border-gray-200 pt-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-lg font-medium text-gray-900">
            {t('enrollment.coursePrice')}
          </span>
          <div className="text-right">
            <div className="text-2xl font-bold text-gray-900">
              {formatPrice(course.price)}
            </div>
            {course.originalPrice && course.originalPrice > course.price && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 line-through">
                  {formatPrice(course.originalPrice)}
                </span>
                <span className="text-sm bg-green-100 text-green-800 px-2 py-1 rounded-full">
                  -{getSavingPercentage()}%
                </span>
              </div>
            )}
          </div>
        </div>

        {getSavingAmount() > 0 && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
            <div className="flex items-center gap-2">
              <Icon name="tag" className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-800">
                {t('enrollment.youSave')} {formatPrice(getSavingAmount())}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* What's Included */}
      <div className="border-t border-gray-200 pt-6 mb-6">
        <h4 className="font-semibold text-gray-900 mb-4">
          {t('enrollment.whatsIncluded')}
        </h4>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Icon name="clock" className="w-4 h-4 text-green-600" />
            <span className="text-sm text-gray-700">
              {course.duration} {t('courses.hours')} {t('enrollment.content')}
            </span>
          </div>
          {course.features.map((feature, index) => (
            <div key={index} className="flex items-center gap-3">
              <Icon name="check" className="w-4 h-4 text-green-600" />
              <span className="text-sm text-gray-700">{feature}</span>
            </div>
          ))}
          {course.certificate && (
            <div className="flex items-center gap-3">
              <Icon name="award" className="w-4 h-4 text-green-600" />
              <span className="text-sm text-gray-700">
                {t('course.certificateOfCompletion')}
              </span>
            </div>
          )}
          <div className="flex items-center gap-3">
            <Icon name="smartphone" className="w-4 h-4 text-green-600" />
            <span className="text-sm text-gray-700">
              {t('enrollment.mobileAccess')}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Icon name="infinity" className="w-4 h-4 text-green-600" />
            <span className="text-sm text-gray-700">
              {course.accessDuration === 'lifetime' 
                ? t('enrollment.lifetimeAccess')
                : `${course.accessDuration} ${t('enrollment.access')}`
              }
            </span>
          </div>
        </div>
      </div>

      {/* Money Back Guarantee */}
      {course.price > 0 && (
        <div className="border-t border-gray-200 pt-6">
          <div className="flex items-center gap-3 text-center">
            <Icon name="shield-check" className="w-5 h-5 text-blue-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-gray-900">
                {t('enrollment.moneyBackGuarantee')}
              </p>
              <p className="text-xs text-gray-600">
                {t('enrollment.guaranteeDescription')}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}