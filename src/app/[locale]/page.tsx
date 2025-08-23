import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Icon } from '@/components/ui/Icon';
import { Testimonials, SocialProof } from '@/components/ui/Testimonials';
import { Benefits } from '@/components/ui/Benefits';

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomePageProps) {
  // Resolve params on server side for better performance
  const { locale } = await params;
  
  const t = await getTranslations();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            {t('home.heroTitle')}
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 mb-8 max-w-3xl mx-auto">
            {t('home.heroDescription')}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href={`/${locale}/courses`}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-1"
            >
              {t('home.browseCourses')}
            </Link>
            <Link
              href={`/${locale}/about`}
              className="border-2 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white px-8 py-4 rounded-lg font-semibold text-lg transition-all duration-200"
            >
              {t('navigation.about')}
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold text-blue-600 mb-2">25,000+</div>
              <div className="text-gray-600 text-sm md:text-base">{t('home.stats.students')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold text-blue-600 mb-2">500+</div>
              <div className="text-gray-600 text-sm md:text-base">{t('home.stats.courses')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold text-blue-600 mb-2">50+</div>
              <div className="text-gray-600 text-sm md:text-base">{t('home.stats.instructors')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold text-blue-600 mb-2">15,000+</div>
              <div className="text-gray-600 text-sm md:text-base">{t('home.stats.certificates')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Courses Preview */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              {t('home.featuredCourses')}
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              اكتشف مجموعة مختارة من أفضل الدورات التعليمية المتاحة على المنصة
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {/* Course Preview Cards */}
            <div className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
              <div className="h-48 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Icon name="book-open" className="w-16 h-16 text-white opacity-80" />
              </div>
              <div className="p-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm text-gray-600">جامعة السودان للعلوم والتكنولوجيا</span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  أساسيات البرمجة بلغة Python
                </h3>
                <p className="text-gray-600 text-sm mb-4">
                  تعلم أساسيات البرمجة باستخدام لغة Python من البداية حتى الاحتراف
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <Icon name="users" className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-600">1,250 طالب</span>
                  </div>
                  <span className="px-3 py-1 bg-green-500 text-white text-sm rounded-full font-medium">
                    مجاني
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
              <div className="h-48 bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center">
                <Icon name="globe" className="w-16 h-16 text-white opacity-80" />
              </div>
              <div className="p-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm text-gray-600">معهد التقنية المتقدمة</span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  تطوير المواقع الإلكترونية المتقدم
                </h3>
                <p className="text-gray-600 text-sm mb-4">
                  دورة شاملة في تطوير المواقع الإلكترونية باستخدام أحدث التقنيات
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <Icon name="users" className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-600">890 طالب</span>
                  </div>
                  <span className="px-3 py-1 bg-blue-600 text-white text-sm rounded-full font-medium">
                    299 ر.س
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
              <div className="h-48 bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
                <Icon name="award" className="w-16 h-16 text-white opacity-80" />
              </div>
              <div className="p-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm text-gray-600">مركز الذكاء الاصطناعي</span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  أساسيات الذكاء الاصطناعي
                </h3>
                <p className="text-gray-600 text-sm mb-4">
                  مقدمة شاملة في مجال الذكاء الاصطناعي وتطبيقاته العملية
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <Icon name="users" className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-600">2,100 طالب</span>
                  </div>
                  <span className="px-3 py-1 bg-blue-600 text-white text-sm rounded-full font-medium">
                    199 ر.س
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="text-center">
            <Link
              href={`/${locale}/courses`}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-semibold transition-colors duration-200"
            >
              عرض جميع الدورات
              <Icon name="chevron-left" className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              {t('home.categories')}
            </h2>
            <p className="text-lg text-gray-600">
              استكشف مختلف المجالات التعليمية المتاحة
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {[
              { name: 'تقنية المعلومات', icon: 'book-open', color: 'bg-blue-100 text-blue-600' },
              { name: 'إدارة الأعمال', icon: 'award', color: 'bg-green-100 text-green-600' },
              { name: 'تصميم', icon: 'heart', color: 'bg-purple-100 text-purple-600' },
              { name: 'تسويق', icon: 'globe', color: 'bg-orange-100 text-orange-600' },
              { name: 'ذكاء اصطناعي', icon: 'star', color: 'bg-red-100 text-red-600' },
              { name: 'الطب', icon: 'plus', color: 'bg-teal-100 text-teal-600' },
            ].map((category, index) => (
              <div key={index} className="text-center group cursor-pointer">
                <div className={`${category.color} w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform duration-200`}>
                  <Icon name={category.icon as any} className="w-8 h-8" />
                </div>
                <h3 className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors duration-200">
                  {category.name}
                </h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <Benefits />

      {/* Testimonials Section */}
      <Testimonials />

      {/* Social Proof */}
      <SocialProof />

      {/* CTA Section */}
      <section className="py-20 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            {t('home.startLearning')}
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            انضم إلى آلاف الطلاب واحصل على شهادات معتمدة في مجالك المفضل
          </p>
          <Link
            href={`/${locale}/register`}
            className="bg-white text-blue-600 hover:bg-gray-100 px-8 py-4 rounded-lg font-semibold text-lg transition-colors duration-200 inline-block"
          >
            ابدأ مجاناً اليوم
          </Link>
        </div>
      </section>
    </div>
  );
}