import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Course, CourseLevel, CourseStatus } from '@/types';
import { Icon } from '@/components/ui/Icon';

// Mock course data (same as in courses/page.tsx but extended)
const mockCourses = [
  {
    id: '1',
    titleAr: 'أساسيات البرمجة بلغة Python',
    titleEn: 'Python Programming Fundamentals',
    descriptionAr: 'تعلم أساسيات البرمجة باستخدام لغة Python من البداية حتى الاحتراف. هذه الدورة مصممة للمبتدئين الذين يريدون دخول عالم البرمجة والتطوير',
    descriptionEn: 'Learn Python programming fundamentals from beginner to advanced level. This course is designed for beginners who want to enter the world of programming and development',
    categoryId: 'tech',
    organizationId: 'suda',
    instructorId: 'instructor1',
    thumbnailUrl: '',
    price: 0,
    duration: 40,
    level: CourseLevel.BEGINNER,
    status: CourseStatus.PUBLISHED,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    organization: { 
      name: 'جامعة السودان للعلوم والتكنولوجيا', 
      logo: '',
      description: 'مؤسسة تعليمية رائدة في مجال التقنية والعلوم'
    },
    category: { name: 'تقنية المعلومات' },
    instructor: { 
      name: 'د. أحمد محمد', 
      avatar: '',
      bio: 'دكتور في علوم الحاسوب مع خبرة 15 عام في التدريس والبحث الأكاديمي',
      expertise: ['Python', 'الذكاء الاصطناعي', 'علوم البيانات']
    },
    enrollmentCount: 1250,
    rating: 4.8,
    reviewCount: 156,
    language: 'العربية',
    requirements: [
      'لا توجد متطلبات مسبقة',
      'جهاز كمبيوتر أو لابتوب',
      'اتصال بالإنترنت',
      'الرغبة في التعلم'
    ],
    whatYouWillLearn: [
      'أساسيات لغة Python وقواعد البيانات',
      'التعامل مع المتغيرات والدوال',
      'البرمجة الكائنية في Python',
      'بناء تطبيقات عملية',
      'التعامل مع المكتبات الأساسية',
      'حل المشاكل البرمجية'
    ],
    syllabus: [
      {
        title: 'مقدمة في البرمجة',
        lessons: [
          'ما هي البرمجة؟',
          'لماذا Python؟',
          'إعداد بيئة التطوير'
        ]
      },
      {
        title: 'الأساسيات',
        lessons: [
          'المتغيرات وأنواع البيانات',
          'العمليات الحسابية',
          'الشروط والحلقات'
        ]
      },
      {
        title: 'الدوال والوحدات',
        lessons: [
          'إنشاء الدوال',
          'المعاملات والإرجاع',
          'استيراد الوحدات'
        ]
      },
      {
        title: 'المشروع النهائي',
        lessons: [
          'تطبيق عملي',
          'اختبار وتجريب',
          'نشر التطبيق'
        ]
      }
    ],
    certificate: true,
    hasExam: true,
    previewLessons: [
      'مقدمة في البرمجة',
      'ما هي البرمجة؟'
    ]
  },
  // Add more mock courses as needed
];

interface CourseDetailPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export default async function CourseDetailPage({ params }: CourseDetailPageProps) {
  // Resolve params on server side for better performance
  const { locale, id } = await params;
  
  const t = await getTranslations();
  
  // Find the course
  const course = mockCourses.find(c => c.id === id);
  
  if (!course) {
    notFound();
  }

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
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <nav className="flex" aria-label="Breadcrumb">
            <ol className="flex items-center space-x-4 space-x-reverse">
              <li>
                <Link href={`/${locale}`} className="text-gray-500 hover:text-blue-600 transition-colors">
                  {t('navigation.home')}
                </Link>
              </li>
              <li>
                <Icon name="chevron-left" className="w-4 h-4 text-gray-400 mx-2" />
                <Link href={`/${locale}/courses`} className="text-gray-500 hover:text-blue-600 transition-colors">
                  {t('navigation.courses')}
                </Link>
              </li>
              <li>
                <Icon name="chevron-left" className="w-4 h-4 text-gray-400 mx-2" />
                <span className="text-gray-900 font-medium truncate max-w-xs">
                  {courseTitle}
                </span>
              </li>
            </ol>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="lg:grid lg:grid-cols-3 lg:gap-12">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Course Header */}
            <div className="bg-white rounded-lg shadow-sm p-8 mb-8">
              {/* Course Image/Thumbnail */}
              <div className="relative h-64 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg mb-6 overflow-hidden">
                {course.thumbnailUrl ? (
                  <Image
                    src={course.thumbnailUrl}
                    alt={courseTitle}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <Icon name="book-open" className="w-24 h-24 text-white opacity-80" />
                  </div>
                )}
                
                {/* Level Badge */}
                <div className="absolute top-4 ltr:left-4 rtl:right-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getLevelColor(course.level)}`}>
                    {t(`courses.levels.${course.level}`)}
                  </span>
                </div>
              </div>

              {/* Course Meta Info */}
              <div className="mb-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex items-center gap-2">
                    {course.organization.logo && (
                      <Image
                        src={course.organization.logo}
                        alt={course.organization.name}
                        width={24}
                        height={24}
                        className="rounded-full"
                      />
                    )}
                    <span className="text-sm text-blue-600 font-medium">
                      {course.organization.name}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">•</span>
                  <span className="text-sm text-gray-600">{course.category.name}</span>
                </div>

                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                  {courseTitle}
                </h1>

                <p className="text-lg text-gray-600 mb-6">
                  {courseDescription}
                </p>

                {/* Rating and Stats */}
                <div className="flex items-center gap-6 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center">
                      {renderStars(course.rating)}
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {course.rating.toFixed(1)}
                    </span>
                    <span className="text-sm text-gray-600">
                      ({course.reviewCount} {t('course.reviews')})
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">•</span>
                  <div className="flex items-center gap-1">
                    <Icon name="users" className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-600">
                      {course.enrollmentCount.toLocaleString()} {t('courses.students')}
                    </span>
                  </div>
                </div>

                {/* Course Details */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <Icon name="clock" className="w-5 h-5 text-gray-500 mx-auto mb-1" />
                    <div className="text-sm text-gray-600">
                      {course.duration} {t('courses.hours')}
                    </div>
                    <div className="text-xs text-gray-500">{t('course.duration')}</div>
                  </div>
                  <div className="text-center">
                    <Icon name="globe" className="w-5 h-5 text-gray-500 mx-auto mb-1" />
                    <div className="text-sm text-gray-600">{course.language}</div>
                    <div className="text-xs text-gray-500">{t('course.language')}</div>
                  </div>
                  <div className="text-center">
                    <Icon name="award" className="w-5 h-5 text-gray-500 mx-auto mb-1" />
                    <div className="text-sm text-gray-600">
                      {course.certificate ? 'متاح' : 'غير متاح'}
                    </div>
                    <div className="text-xs text-gray-500">{t('course.certificate')}</div>
                  </div>
                  <div className="text-center">
                    <Icon name="check-circle" className="w-5 h-5 text-gray-500 mx-auto mb-1" />
                    <div className="text-sm text-gray-600">
                      {course.hasExam ? 'يتطلب امتحان' : 'بدون امتحان'}
                    </div>
                    <div className="text-xs text-gray-500">الامتحان</div>
                  </div>
                </div>
              </div>
            </div>

            {/* What You'll Learn */}
            <div className="bg-white rounded-lg shadow-sm p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                {t('course.whatYouWillLearn')}
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                {course.whatYouWillLearn.map((item, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <Icon name="check-circle" className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Course Syllabus */}
            <div className="bg-white rounded-lg shadow-sm p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                {t('course.syllabus')}
              </h2>
              <div className="space-y-4">
                {course.syllabus.map((module, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg">
                    <div className="p-4 bg-gray-50 flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900">
                        {index + 1}. {module.title}
                      </h3>
                      <span className="text-sm text-gray-600">
                        {module.lessons.length} دروس
                      </span>
                    </div>
                    <div className="p-4">
                      <ul className="space-y-2">
                        {module.lessons.map((lesson, lessonIndex) => (
                          <li key={lessonIndex} className="flex items-center gap-2">
                            <Icon name="play" className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-700">{lesson}</span>
                            {course.previewLessons.includes(lesson) && (
                              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                {t('courses.preview')}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Requirements */}
            <div className="bg-white rounded-lg shadow-sm p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                {t('course.requirements')}
              </h2>
              <ul className="space-y-2">
                {course.requirements.map((requirement, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <Icon name="check" className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">{requirement}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Instructor */}
            <div className="bg-white rounded-lg shadow-sm p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                {t('course.aboutInstructor')}
              </h2>
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                  {course.instructor.avatar ? (
                    <Image
                      src={course.instructor.avatar}
                      alt={course.instructor.name}
                      width={64}
                      height={64}
                      className="rounded-full"
                    />
                  ) : (
                    <Icon name="user" className="w-8 h-8 text-gray-600" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {course.instructor.name}
                  </h3>
                  <p className="text-gray-600 mb-4">{course.instructor.bio}</p>
                  {course.instructor.expertise && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">المجالات:</h4>
                      <div className="flex flex-wrap gap-2">
                        {course.instructor.expertise.map((skill, index) => (
                          <span
                            key={index}
                            className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 mt-8 lg:mt-0">
            <div className="sticky top-8">
              {/* Enrollment Card */}
              <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                <div className="text-center mb-6">
                  <div className="text-3xl font-bold text-gray-900 mb-2">
                    {formatPrice(course.price)}
                  </div>
                  {course.price > 0 && (
                    <div className="text-sm text-gray-600">
                      دفعة واحدة - وصول مدى الحياة
                    </div>
                  )}
                </div>

                <Link
                  href={`/${locale}/courses/${id}/enroll`}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 mb-4 block text-center"
                >
                  {course.price === 0 ? t('course.enrollFree') : t('course.enrollNow')}
                </Link>

                {course.hasExam && (
                  <Link
                    href={`/${locale}/courses/${id}/exam`}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 mb-4 block text-center flex items-center justify-center gap-2"
                  >
                    <Icon name="clipboard-list" className="w-4 h-4" />
                    دخول الامتحان
                  </Link>
                )}

                {course.previewLessons.length > 0 && (
                  <Link
                    href={`/${locale}/courses/${id}/learn`}
                    className="w-full border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium py-2 px-4 rounded-lg transition-colors duration-200 mb-4 block text-center"
                  >
                    {t('courses.preview')} مجاني
                  </Link>
                )}

                <div className="text-center text-sm text-gray-600 mb-4">
                  ضمان استرداد الأموال لمدة 30 يوم
                </div>

                {/* Course Features */}
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Icon name="clock" className="w-4 h-4 text-gray-500" />
                    <span>{course.duration} ساعة من المحتوى</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Icon name="play" className="w-4 h-4 text-gray-500" />
                    <span>محاضرات فيديو عالية الجودة</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Icon name="download" className="w-4 h-4 text-gray-500" />
                    <span>مواد قابلة للتحميل</span>
                  </div>
                  {course.certificate && (
                    <div className="flex items-center gap-2">
                      <Icon name="award" className="w-4 h-4 text-gray-500" />
                      <span>شهادة إتمام معتمدة</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Icon name="globe" className="w-4 h-4 text-gray-500" />
                    <span>وصول مدى الحياة</span>
                  </div>
                </div>
              </div>

              {/* Share Course */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="font-semibold text-gray-900 mb-4">شارك هذه الدورة</h3>
                <div className="flex items-center gap-3">
                  <button className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                    <Icon name="facebook" className="w-4 h-4" />
                  </button>
                  <button className="p-2 bg-sky-500 text-white rounded-lg hover:bg-sky-600 transition-colors">
                    <Icon name="twitter" className="w-4 h-4" />
                  </button>
                  <button className="p-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors">
                    <Icon name="linkedin" className="w-4 h-4" />
                  </button>
                  <button className="p-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors">
                    <Icon name="share" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Metadata for SEO
export async function generateMetadata({ params }: CourseDetailPageProps) {
  const resolvedParams = await params;
  const { locale, id } = resolvedParams;
  
  // Find the course
  const course = mockCourses.find(c => c.id === id);
  
  if (!course) {
    return {
      title: 'Course Not Found',
      description: 'The requested course could not be found.'
    };
  }

  const courseTitle = locale === 'ar' ? course.titleAr : course.titleEn;
  const courseDescription = locale === 'ar' ? course.descriptionAr : course.descriptionEn;

  return {
    title: `${courseTitle} | منصة سودا التعليمية`,
    description: courseDescription,
    keywords: `دورة, تعليم, ${courseTitle}, ${course.category.name}, ${course.organization.name}`,
    openGraph: {
      title: courseTitle,
      description: courseDescription,
      type: 'website',
      locale: locale === 'ar' ? 'ar_SA' : 'en_US',
      images: course.thumbnailUrl ? [
        {
          url: course.thumbnailUrl,
          width: 1200,
          height: 630,
          alt: courseTitle,
        }
      ] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: courseTitle,
      description: courseDescription,
      images: course.thumbnailUrl ? [course.thumbnailUrl] : [],
    },
  };
}