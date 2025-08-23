'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Course, CourseLevel, CourseStatus } from '@/types';
import { CourseCard } from '@/components/courses/CourseCard';
import { Icon } from '@/components/ui/Icon';

// Mock data for courses
const mockCourses = [
  {
    id: '1',
    titleAr: 'أساسيات البرمجة بلغة Python',
    titleEn: 'Python Programming Fundamentals',
    descriptionAr: 'تعلم أساسيات البرمجة باستخدام لغة Python من البداية حتى الاحتراف',
    descriptionEn: 'Learn Python programming fundamentals from beginner to advanced level',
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
    organization: { name: 'جامعة السودان للعلوم والتكنولوجيا', logo: '' },
    category: { name: 'تقنية المعلومات' },
    instructor: { name: 'د. أحمد محمد', avatar: '' },
    enrollmentCount: 1250,
    rating: 4.8,
    reviewCount: 156
  },
  {
    id: '2',
    titleAr: 'تطوير المواقع الإلكترونية المتقدم',
    titleEn: 'Advanced Web Development',
    descriptionAr: 'دورة شاملة في تطوير المواقع الإلكترونية باستخدام أحدث التقنيات',
    descriptionEn: 'Comprehensive course in web development using modern technologies',
    categoryId: 'tech',
    organizationId: 'tech-institute',
    instructorId: 'instructor2',
    thumbnailUrl: '',
    price: 299,
    duration: 60,
    level: CourseLevel.ADVANCED,
    status: CourseStatus.PUBLISHED,
    createdAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-05'),
    organization: { name: 'معهد التقنية المتقدمة', logo: '' },
    category: { name: 'تطوير الويب' },
    instructor: { name: 'م. فاطمة علي', avatar: '' },
    enrollmentCount: 890,
    rating: 4.6,
    reviewCount: 89
  },
  {
    id: '3',
    titleAr: 'أساسيات الذكاء الاصطناعي',
    titleEn: 'Artificial Intelligence Basics',
    descriptionAr: 'مقدمة شاملة في مجال الذكاء الاصطناعي وتطبيقاته العملية',
    descriptionEn: 'Comprehensive introduction to AI and its practical applications',
    categoryId: 'ai',
    organizationId: 'ai-center',
    instructorId: 'instructor3',
    thumbnailUrl: '',
    price: 199,
    duration: 35,
    level: CourseLevel.INTERMEDIATE,
    status: CourseStatus.PUBLISHED,
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-10'),
    organization: { name: 'مركز الذكاء الاصطناعي', logo: '' },
    category: { name: 'ذكاء اصطناعي' },
    instructor: { name: 'د. محمد حسن', avatar: '' },
    enrollmentCount: 2100,
    rating: 4.9,
    reviewCount: 234
  },
  {
    id: '4',
    titleAr: 'إدارة المشاريع الاحترافية',
    titleEn: 'Professional Project Management',
    descriptionAr: 'تعلم مهارات إدارة المشاريع والقيادة الفعالة في بيئة العمل',
    descriptionEn: 'Learn project management skills and effective leadership',
    categoryId: 'business',
    organizationId: 'business-school',
    instructorId: 'instructor4',
    thumbnailUrl: '',
    price: 149,
    duration: 25,
    level: CourseLevel.INTERMEDIATE,
    status: CourseStatus.PUBLISHED,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
    organization: { name: 'مدرسة الأعمال الدولية', logo: '' },
    category: { name: 'إدارة الأعمال' },
    instructor: { name: 'أ. سارة أحمد', avatar: '' },
    enrollmentCount: 567,
    rating: 4.5,
    reviewCount: 67
  },
  {
    id: '5',
    titleAr: 'التسويق الرقمي المتكامل',
    titleEn: 'Integrated Digital Marketing',
    descriptionAr: 'استراتيجيات التسويق الرقمي الحديثة ووسائل التواصل الاجتماعي',
    descriptionEn: 'Modern digital marketing strategies and social media',
    categoryId: 'marketing',
    organizationId: 'marketing-hub',
    instructorId: 'instructor5',
    thumbnailUrl: '',
    price: 0,
    duration: 30,
    level: CourseLevel.BEGINNER,
    status: CourseStatus.PUBLISHED,
    createdAt: new Date('2024-01-20'),
    updatedAt: new Date('2024-01-20'),
    organization: { name: 'مركز التسويق الإبداعي', logo: '' },
    category: { name: 'تسويق' },
    instructor: { name: 'م. خالد محمود', avatar: '' },
    enrollmentCount: 1800,
    rating: 4.7,
    reviewCount: 198
  },
  {
    id: '6',
    titleAr: 'تصميم الجرافيك الاحترافي',
    titleEn: 'Professional Graphic Design',
    descriptionAr: 'تعلم أسس التصميم الجرافيكي واستخدام برامج التصميم المتقدمة',
    descriptionEn: 'Learn graphic design fundamentals and advanced design software',
    categoryId: 'design',
    organizationId: 'design-academy',
    instructorId: 'instructor6',
    thumbnailUrl: '',
    price: 179,
    duration: 45,
    level: CourseLevel.INTERMEDIATE,
    status: CourseStatus.PUBLISHED,
    createdAt: new Date('2024-01-25'),
    updatedAt: new Date('2024-01-25'),
    organization: { name: 'أكاديمية التصميم المبدع', logo: '' },
    category: { name: 'تصميم' },
    instructor: { name: 'أ. منى عبدالله', avatar: '' },
    enrollmentCount: 720,
    rating: 4.4,
    reviewCount: 82
  },
];

const categories = [
  { id: 'all', name: 'جميع الفئات' },
  { id: 'tech', name: 'تقنية المعلومات' },
  { id: 'business', name: 'إدارة الأعمال' },
  { id: 'design', name: 'تصميم' },
  { id: 'marketing', name: 'تسويق' },
  { id: 'ai', name: 'ذكاء اصطناعي' },
];

interface CoursesPageProps {
  params: Promise<{ locale: string }>;
}

export default function CoursesPage({ params }: CoursesPageProps) {
  const [resolvedParams, setResolvedParams] = React.useState<{ locale: string } | null>(null);
  const searchParams = useSearchParams();
  
  // Resolve params
  React.useEffect(() => {
    params.then(setResolvedParams);
  }, [params]);

  const t = useTranslations();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  // Set initial category from URL params
  useEffect(() => {
    const categoryParam = searchParams?.get('category');
    if (categoryParam && categories.find(c => c.id === categoryParam)) {
      setSelectedCategory(categoryParam);
    }
  }, [searchParams]);
  const [selectedLevel, setSelectedLevel] = useState('all');
  const [selectedPriceType, setSelectedPriceType] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'rating'>('newest');

  const filteredCourses = useMemo(() => {
    let filtered = mockCourses;

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(course => {
        const title = resolvedParams?.locale === 'ar' ? course.titleAr : course.titleEn;
        const description = resolvedParams?.locale === 'ar' ? course.descriptionAr : course.descriptionEn;
        const query = searchQuery.toLowerCase();
        return title.toLowerCase().includes(query) || 
               description.toLowerCase().includes(query) ||
               course.instructor.name.toLowerCase().includes(query) ||
               course.organization.name.toLowerCase().includes(query);
      });
    }

    // Category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(course => course.categoryId === selectedCategory);
    }

    // Level filter
    if (selectedLevel !== 'all') {
      filtered = filtered.filter(course => course.level === selectedLevel);
    }

    // Price type filter
    if (selectedPriceType !== 'all') {
      if (selectedPriceType === 'free') {
        filtered = filtered.filter(course => course.price === 0);
      } else if (selectedPriceType === 'paid') {
        filtered = filtered.filter(course => course.price > 0);
      }
    }

    // Sort
    switch (sortBy) {
      case 'popular':
        filtered.sort((a, b) => b.enrollmentCount - a.enrollmentCount);
        break;
      case 'rating':
        filtered.sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
      default:
        filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        break;
    }

    return filtered;
  }, [searchQuery, selectedCategory, selectedLevel, selectedPriceType, sortBy, resolvedParams]);

  // Get current category info
  const currentCategory = categories.find(c => c.id === selectedCategory);

  if (!resolvedParams) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumb */}
          {resolvedParams && (
            <div className="mb-6">
              <nav className="flex" aria-label="Breadcrumb">
                <ol className="inline-flex items-center space-x-1 md:space-x-3 rtl:space-x-reverse">
                  <li className="inline-flex items-center">
                    <Link
                      href={`/${resolvedParams.locale}`}
                      className="text-gray-500 hover:text-blue-600 transition-colors duration-200"
                    >
                      <Icon name="home" className="w-4 h-4 ml-1" />
                      {t('navigation.home')}
                    </Link>
                  </li>
                  <li>
                    <div className="flex items-center">
                      <Icon name="chevron-left" className="w-4 h-4 text-gray-400 mx-2" />
                      <Link
                        href={`/${resolvedParams.locale}/categories`}
                        className="text-gray-500 hover:text-blue-600 transition-colors duration-200"
                      >
                        {t('home.categories')}
                      </Link>
                    </div>
                  </li>
                  <li>
                    <div className="flex items-center">
                      <Icon name="chevron-left" className="w-4 h-4 text-gray-400 mx-2" />
                      <span className="text-gray-900 font-medium">
                        {currentCategory && selectedCategory !== 'all' 
                          ? currentCategory.name 
                          : t('courses.title')}
                      </span>
                    </div>
                  </li>
                </ol>
              </nav>
            </div>
          )}

          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {currentCategory && selectedCategory !== 'all' 
                ? `دورات ${currentCategory.name}`
                : t('courses.title')}
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {currentCategory && selectedCategory !== 'all'
                ? `اكتشف دورات ${currentCategory.name} المتخصصة وطور مهاراتك في هذا المجال`
                : t('courses.description')}
            </p>
          </div>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto">
            <div className="relative">
              <Icon 
                name="search" 
                className="absolute ltr:left-3 rtl:right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" 
              />
              <input
                type="text"
                placeholder={t('courses.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full ltr:pl-10 rtl:pr-10 ltr:pr-4 rtl:pl-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          <div className="lg:w-1/4">
            <div className="bg-white rounded-lg shadow-sm p-6 space-y-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {t('common.filter')}
              </h3>

              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('courses.filterByCategory')}
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Level Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('courses.filterByLevel')}
                </label>
                <select
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">جميع المستويات</option>
                  <option value={CourseLevel.BEGINNER}>{t('courses.levels.BEGINNER')}</option>
                  <option value={CourseLevel.INTERMEDIATE}>{t('courses.levels.INTERMEDIATE')}</option>
                  <option value={CourseLevel.ADVANCED}>{t('courses.levels.ADVANCED')}</option>
                </select>
              </div>

              {/* Price Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('courses.filterByPrice')}
                </label>
                <select
                  value={selectedPriceType}
                  onChange={(e) => setSelectedPriceType(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">جميع الأسعار</option>
                  <option value="free">{t('courses.priceTypes.free')}</option>
                  <option value="paid">{t('courses.priceTypes.paid')}</option>
                </select>
              </div>

              {/* Sort By */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ترتيب حسب
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="newest">الأحدث</option>
                  <option value="popular">الأكثر شعبية</option>
                  <option value="rating">الأعلى تقييماً</option>
                </select>
              </div>
            </div>
          </div>

          {/* Courses Grid */}
          <div className="lg:w-3/4">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <p className="text-gray-600">
                  {filteredCourses.length} دورة متاحة
                </p>
                {selectedCategory !== 'all' && currentCategory && (
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">في</span>
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                      {currentCategory.name}
                    </span>
                    <button
                      onClick={() => setSelectedCategory('all')}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      إزالة الفلتر
                    </button>
                  </div>
                )}
              </div>
            </div>

            {filteredCourses.length === 0 ? (
              <div className="text-center py-12">
                <Icon name="search" className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  لا توجد دورات مطابقة
                </h3>
                <p className="text-gray-600">
                  جرب تغيير معايير البحث أو المرشحات
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredCourses.map(course => (
                  <CourseCard
                    key={course.id}
                    course={course as any}
                    locale={resolvedParams.locale}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}