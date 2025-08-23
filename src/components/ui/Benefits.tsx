'use client';

import { useTranslations } from 'next-intl';
import { Icon } from './Icon';

interface Benefit {
  title: string;
  description: string;
  icon: string;
  color: string;
}

export function Benefits() {
  const t = useTranslations();

  const benefits: Benefit[] = [
    {
      title: t('home.benefit1.title'),
      description: t('home.benefit1.description'),
      icon: 'award',
      color: 'bg-blue-100 text-blue-600',
    },
    {
      title: t('home.benefit2.title'),
      description: t('home.benefit2.description'),
      icon: 'users',
      color: 'bg-green-100 text-green-600',
    },
    {
      title: t('home.benefit3.title'),
      description: t('home.benefit3.description'),
      icon: 'clock',
      color: 'bg-purple-100 text-purple-600',
    },
    {
      title: t('home.benefit4.title'),
      description: t('home.benefit4.description'),
      icon: 'refresh',
      color: 'bg-orange-100 text-orange-600',
    },
  ];

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('home.whyChooseUs')}
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            اكتشف المزايا الفريدة التي تجعل منصتنا الخيار الأمثل لرحلتك التعليمية
          </p>
        </div>

        {/* Benefits Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {benefits.map((benefit, index) => (
            <div
              key={index}
              className="text-center group hover:scale-105 transition-transform duration-300"
            >
              {/* Icon */}
              <div className="mb-6">
                <div className={`${benefit.color} w-16 h-16 rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform duration-200`}>
                  <Icon name={benefit.icon as any} className="w-8 h-8" />
                </div>
              </div>

              {/* Content */}
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                {benefit.title}
              </h3>
              <p className="text-gray-600 leading-relaxed">
                {benefit.description}
              </p>
            </div>
          ))}
        </div>

        {/* Additional Features */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 text-center">
            <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Icon name="shield" className="w-6 h-6 text-white" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">
              تقييم يدوي دقيق
            </h4>
            <p className="text-gray-600 text-sm">
              جميع الامتحانات تقيم يدوياً من قبل خبراء لضمان العدالة والدقة
            </p>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 text-center">
            <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Icon name="globe" className="w-6 h-6 text-white" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">
              دعم متعدد اللغات
            </h4>
            <p className="text-gray-600 text-sm">
              واجهة تدعم العربية والإنجليزية مع تخطيط RTL/LTR تلقائي
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 text-center">
            <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Icon name="smartphone" className="w-6 h-6 text-white" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">
              متوافق مع الجوال
            </h4>
            <p className="text-gray-600 text-sm">
              تجربة متميزة على جميع الأجهزة من الجوال للكمبيوتر المكتبي
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}