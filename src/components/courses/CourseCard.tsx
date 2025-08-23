'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Course, CourseLevel } from '@/types';
import { Icon } from '@/components/ui/Icon';

interface CourseCardProps {
  course: Course & {
    organization: { name: string; logo?: string };
    category: { name: string };
    instructor: { name: string; avatar?: string };
    enrollmentCount: number;
    rating: number;
    reviewCount: number;
  };
  locale: string;
}

export const CourseCard: React.FC<CourseCardProps> = ({ course, locale }) => {
  const t = useTranslations();
  
  const courseTitle = locale === 'ar' ? course.titleAr : course.titleEn;
  const courseDescription = locale === 'ar' ? course.descriptionAr : course.descriptionEn;
  
  const formatPrice = (price: number) => {
    if (price === 0) return t('courses.free');
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: 'SAR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const getLevelColor = (level: CourseLevel) => {
    switch (level) {
      case CourseLevel.BEGINNER:
        return 'bg-green-100 text-green-800';
      case CourseLevel.INTERMEDIATE:
        return 'bg-yellow-100 text-yellow-800';
      case CourseLevel.ADVANCED:
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, index) => (
      <Icon
        key={index}
        name={index < Math.floor(rating) ? 'star-filled' : 'star-outline'}
        className={`w-4 h-4 ${
          index < Math.floor(rating) ? 'text-yellow-400' : 'text-gray-300'
        }`}
      />
    ));
  };

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden group">
      {/* Course Thumbnail */}
      <div className="relative h-48 bg-gradient-to-br from-blue-500 to-purple-600">
        {course.thumbnailUrl ? (
          <Image
            src={course.thumbnailUrl}
            alt={courseTitle}
            fill
            className="object-cover"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <Icon name="book-open" className="w-16 h-16 text-white opacity-80" />
          </div>
        )}
        
        {/* Price Badge */}
        <div className="absolute top-4 ltr:right-4 rtl:left-4">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            course.price === 0 
              ? 'bg-green-500 text-white' 
              : 'bg-white text-gray-800 shadow-sm'
          }`}>
            {formatPrice(course.price)}
          </span>
        </div>

        {/* Level Badge */}
        <div className="absolute top-4 ltr:left-4 rtl:right-4">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getLevelColor(course.level)}`}>
            {t(`courses.levels.${course.level}`)}
          </span>
        </div>
      </div>

      <div className="p-6">
        {/* Organization */}
        <div className="flex items-center gap-2 mb-2">
          {course.organization.logo && (
            <Image
              src={course.organization.logo}
              alt={course.organization.name}
              width={20}
              height={20}
              className="rounded-full"
            />
          )}
          <span className="text-sm text-gray-600">{course.organization.name}</span>
        </div>

        {/* Course Title */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
          <Link href={`/${locale}/courses/${course.id}`}>
            {courseTitle}
          </Link>
        </h3>

        {/* Course Description */}
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
          {courseDescription}
        </p>

        {/* Instructor */}
        <div className="flex items-center gap-2 mb-4">
          <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center">
            {course.instructor.avatar ? (
              <Image
                src={course.instructor.avatar}
                alt={course.instructor.name}
                width={24}
                height={24}
                className="rounded-full"
              />
            ) : (
              <Icon name="user" className="w-3 h-3 text-gray-600" />
            )}
          </div>
          <span className="text-sm text-gray-600">{course.instructor.name}</span>
        </div>

        {/* Course Stats */}
        <div className="flex items-center justify-between mb-4">
          {/* Rating */}
          <div className="flex items-center gap-1">
            <div className="flex items-center">
              {renderStars(course.rating)}
            </div>
            <span className="text-sm text-gray-600 ltr:ml-1 rtl:mr-1">
              {course.rating.toFixed(1)} ({course.reviewCount})
            </span>
          </div>

          {/* Duration */}
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <Icon name="clock" className="w-4 h-4" />
            <span>{course.duration} {t('courses.hours')}</span>
          </div>
        </div>

        {/* Enrollment Count */}
        <div className="flex items-center gap-1 mb-4 text-sm text-gray-600">
          <Icon name="users" className="w-4 h-4" />
          <span>{course.enrollmentCount.toLocaleString()} {t('courses.students')}</span>
        </div>

        {/* Action Button */}
        <Link 
          href={`/${locale}/courses/${course.id}`}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white text-center py-2 px-4 rounded-md font-medium transition-colors duration-200 block"
        >
          {course.price === 0 ? t('courses.enrollNow') : t('courses.viewDetails')}
        </Link>
      </div>
    </div>
  );
};