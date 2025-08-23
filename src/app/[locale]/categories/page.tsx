'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';

interface Category {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  icon: string;
  color: string;
  courseCount: number;
}

// Mock categories data
const mockCategories: Category[] = [
  {
    id: 'tech',
    nameAr: 'تقنية المعلومات',
    nameEn: 'Information Technology',
    descriptionAr: 'تعلم أساسيات وتقنيات البرمجة وتطوير البرمجيات',
    descriptionEn: 'Learn programming fundamentals and software development',
    icon: 'code',
    color: 'bg-blue-500',
    courseCount: 25,
  },
  {
    id: 'business',
    nameAr: 'إدارة الأعمال',
    nameEn: 'Business Management',
    descriptionAr: 'مهارات القيادة وإدارة المشاريع والاستراتيجيات التجارية',
    descriptionEn: 'Leadership skills, project management, and business strategies',
    icon: 'award',
    color: 'bg-green-500',
    courseCount: 18,
  },
  {
    id: 'design',
    nameAr: 'تصميم',
    nameEn: 'Design',
    descriptionAr: 'التصميم الجرافيكي وتصميم واجهات المستخدم',
    descriptionEn: 'Graphic design and user interface design',
    icon: 'heart',
    color: 'bg-purple-500',
    courseCount: 15,
  },
  {
    id: 'marketing',
    nameAr: 'تسويق',
    nameEn: 'Marketing',
    descriptionAr: 'استراتيجيات التسويق الرقمي ووسائل التواصل الاجتماعي',
    descriptionEn: 'Digital marketing strategies and social media',
    icon: 'globe',
    color: 'bg-orange-500',
    courseCount: 12,
  },
  {
    id: 'ai',
    nameAr: 'ذكاء اصطناعي',
    nameEn: 'Artificial Intelligence',
    descriptionAr: 'تعلم الذكاء الاصطناعي وتعلم الآلة وتحليل البيانات',
    descriptionEn: 'Learn AI, machine learning, and data analysis',
    icon: 'cpu',
    color: 'bg-red-500',
    courseCount: 8,
  },
  {
    id: 'health',
    nameAr: 'صحة',
    nameEn: 'Health & Medicine',
    descriptionAr: 'العلوم الطبية والرعاية الصحية والتمريض',
    descriptionEn: 'Medical sciences, healthcare, and nursing',
    icon: 'plus',
    color: 'bg-teal-500',
    courseCount: 10,
  },
  {
    id: 'language',
    nameAr: 'لغات',
    nameEn: 'Languages',
    descriptionAr: 'تعلم اللغات الأجنبية والترجمة',
    descriptionEn: 'Learn foreign languages and translation',
    icon: 'globe',
    color: 'bg-indigo-500',
    courseCount: 22,
  },
  {
    id: 'finance',
    nameAr: 'مالية ومحاسبة',
    nameEn: 'Finance & Accounting',
    descriptionAr: 'إدارة الأموال والمحاسبة والاستثمار',
    descriptionEn: 'Financial management, accounting, and investment',
    icon: 'dollar-sign',
    color: 'bg-yellow-500',
    courseCount: 14,
  },
];

interface CategoriesPageProps {
  params: Promise<{ locale: string }>;
}

export default function CategoriesPage({ params }: CategoriesPageProps) {
  const resolvedParams = useParams();
  const locale = (resolvedParams?.locale as string) || 'ar';
  const t = useTranslations();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              {t('home.categories')}
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              استكشف مجموعة واسعة من المجالات التعليمية واختر المسار المناسب لأهدافك المهنية
            </p>
          </div>
        </div>
      </div>

      {/* Categories Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {mockCategories.map((category) => (
            <Link
              key={category.id}
              href={`/${locale}/courses?category=${category.id}`}
              className="group block"
            >
              <div className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 p-6 h-full">
                {/* Icon */}
                <div className="mb-4">
                  <div className={`${category.color} w-16 h-16 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                    <Icon name={category.icon as any} className="w-8 h-8 text-white" />
                  </div>
                </div>

                {/* Content */}
                <div className="space-y-3">
                  <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors duration-300">
                    {locale === 'ar' ? category.nameAr : category.nameEn}
                  </h3>
                  
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {locale === 'ar' ? category.descriptionAr : category.descriptionEn}
                  </p>

                  {/* Course Count */}
                  <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                    <div className="flex items-center text-gray-500 text-sm">
                      <Icon name="book-open" className="w-4 h-4 ml-1" />
                      {category.courseCount} {t('courses.title')}
                    </div>
                    <Icon 
                      name="chevron-left" 
                      className="w-4 h-4 text-gray-400 group-hover:text-blue-600 transition-colors duration-300" 
                    />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Stats Section */}
        <div className="mt-16 bg-white rounded-2xl shadow-lg p-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              إحصائيات المنصة
            </h2>
            <p className="text-gray-600">
              أرقام تعكس نجاح منصتنا التعليمية
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600 mb-2">
                {mockCategories.reduce((sum, cat) => sum + cat.courseCount, 0)}
              </div>
              <div className="text-gray-600 text-sm">إجمالي الدورات</div>
            </div>
            
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600 mb-2">
                {mockCategories.length}
              </div>
              <div className="text-gray-600 text-sm">مجال تخصص</div>
            </div>
            
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600 mb-2">25,000+</div>
              <div className="text-gray-600 text-sm">طالب مسجل</div>
            </div>
            
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600 mb-2">15,000+</div>
              <div className="text-gray-600 text-sm">شهادة صادرة</div>
            </div>
          </div>
        </div>

        {/* Popular Categories */}
        <div className="mt-16">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              المجالات الأكثر شعبية
            </h2>
            <p className="text-gray-600">
              المجالات التي يختارها الطلاب أكثر من غيرها
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {mockCategories
              .sort((a, b) => b.courseCount - a.courseCount)
              .slice(0, 3)
              .map((category, index) => (
                <Link
                  key={category.id}
                  href={`/${locale}/courses?category=${category.id}`}
                  className="group block bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow duration-300 p-6"
                >
                  <div className="flex items-center space-x-4 rtl:space-x-reverse">
                    <div className="flex-shrink-0">
                      <div className={`${category.color} w-12 h-12 rounded-lg flex items-center justify-center`}>
                        <span className="text-white font-bold text-lg">#{index + 1}</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {locale === 'ar' ? category.nameAr : category.nameEn}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {category.courseCount} دورة متاحة
                      </p>
                    </div>
                    <div className={`${category.color} w-8 h-8 rounded-full flex items-center justify-center`}>
                      <Icon name={category.icon as any} className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        </div>

        {/* Call to Action */}
        <div className="mt-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl p-8 text-center text-white">
          <h2 className="text-2xl font-bold mb-4">
            لم تجد المجال الذي تبحث عنه؟
          </h2>
          <p className="text-blue-100 mb-6">
            تواصل معنا واقترح المجالات التي تود أن نضيفها للمنصة
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href={`/${locale}/courses`}
              className="bg-white text-blue-600 hover:bg-gray-100 px-6 py-3 rounded-lg font-semibold transition-colors duration-200"
            >
              تصفح جميع الدورات
            </Link>
            <Link
              href={`/${locale}/contact`}
              className="border-2 border-white text-white hover:bg-white hover:text-blue-600 px-6 py-3 rounded-lg font-semibold transition-colors duration-200"
            >
              تواصل معنا
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}