import React from 'react';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { EnrollmentForm } from '@/components/features/enrollment/EnrollmentForm';
import { CourseEnrollmentSummary } from '@/components/features/enrollment/CourseEnrollmentSummary';

// Mock course data (same as course detail page)
const mockCourses = [
  {
    id: '1',
    titleAr: 'أساسيات البرمجة بلغة Python',
    titleEn: 'Python Programming Fundamentals',
    descriptionAr: 'تعلم أساسيات البرمجة باستخدام لغة Python من البداية حتى الاحتراف',
    descriptionEn: 'Learn Python programming fundamentals from beginner to advanced level',
    price: 299,
    originalPrice: 399,
    currency: 'SAR',
    thumbnailUrl: '',
    duration: 40,
    instructorName: 'د. أحمد محمد',
    organization: { 
      name: 'جامعة السودان للعلوم والتكنولوجيا',
      logo: ''
    },
    certificate: true,
    hasExam: true,
    accessDuration: 'lifetime', // 'lifetime' | '6months' | '1year'
    features: [
      'محاضرات فيديو عالية الجودة',
      'مواد قابلة للتحميل',
      'شهادة إتمام معتمدة',
      'وصول مدى الحياة',
      'دعم فني متاح 24/7'
    ]
  },
  {
    id: '2',
    titleAr: 'تطوير تطبيقات الويب الحديثة',
    titleEn: 'Modern Web Development',
    descriptionAr: 'تعلم تطوير تطبيقات الويب باستخدام أحدث التقنيات',
    descriptionEn: 'Learn modern web development with latest technologies',
    price: 0, // Free course
    currency: 'SAR',
    thumbnailUrl: '',
    duration: 25,
    instructorName: 'م. فاطمة أحمد',
    organization: { 
      name: 'معهد التقنية المتقدمة',
      logo: ''
    },
    certificate: true,
    hasExam: false,
    accessDuration: 'lifetime',
    features: [
      'محاضرات فيديو تفاعلية',
      'مشاريع عملية',
      'شهادة إتمام',
      'وصول مدى الحياة'
    ]
  }
];

interface EnrollmentPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export default async function EnrollmentPage({ params }: EnrollmentPageProps) {
  const { locale, id } = await params;
  const t = await getTranslations();
  
  // Find the course
  const course = mockCourses.find(c => c.id === id);
  
  if (!course) {
    notFound();
  }

  const courseTitle = locale === 'ar' ? course.titleAr : course.titleEn;
  const courseDescription = locale === 'ar' ? course.descriptionAr : course.descriptionEn;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {course.price === 0 ? t('enrollment.enrollFree') : t('enrollment.enrollPaid')}
          </h1>
          <p className="text-lg text-gray-600">
            {t('enrollment.completeToStart')}
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Course Summary */}
          <div className="order-2 lg:order-1">
            <CourseEnrollmentSummary 
              course={course}
              locale={locale}
            />
          </div>

          {/* Enrollment Form */}
          <div className="order-1 lg:order-2">
            <EnrollmentForm 
              course={course}
              locale={locale}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// Metadata for SEO
export async function generateMetadata({ params }: EnrollmentPageProps) {
  const resolvedParams = await params;
  const { locale, id } = resolvedParams;
  
  const course = mockCourses.find(c => c.id === id);
  
  if (!course) {
    return {
      title: 'Course Not Found',
      description: 'The requested course could not be found.'
    };
  }

  const courseTitle = locale === 'ar' ? course.titleAr : course.titleEn;

  return {
    title: `${t('enrollment.title')} - ${courseTitle} | منصة سودا التعليمية`,
    description: `${t('enrollment.enrollIn')} ${courseTitle}`,
    robots: 'noindex', // Enrollment pages shouldn't be indexed
  };
}