'use client';

import { useTranslations } from 'next-intl';
import { Icon } from './Icon';

interface TestimonialData {
  quote: string;
  author: string;
  role: string;
  rating: number;
}

export function Testimonials() {
  const t = useTranslations();

  const testimonials: TestimonialData[] = [
    {
      quote: t('home.testimonial.quote1'),
      author: t('home.testimonial.author1'),
      role: t('home.testimonial.role1'),
      rating: 5,
    },
    {
      quote: t('home.testimonial.quote2'),
      author: t('home.testimonial.author2'),
      role: t('home.testimonial.role2'),
      rating: 5,
    },
    {
      quote: t('home.testimonial.quote3'),
      author: t('home.testimonial.author3'),
      role: t('home.testimonial.role3'),
      rating: 5,
    },
    {
      quote: t('home.testimonial.quote4'),
      author: t('home.testimonial.author4'),
      role: t('home.testimonial.role4'),
      rating: 4,
    },
  ];

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, index) => (
      <Icon
        key={index}
        name="star"
        className={`w-4 h-4 ${
          index < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
        }`}
      />
    ));
  };

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('testimonials.title')}
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            {t('testimonials.subtitle')}
          </p>
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow duration-300"
            >
              {/* Quote Icon */}
              <div className="mb-4">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Icon name="quote" className="w-5 h-5 text-blue-600" />
                </div>
              </div>

              {/* Testimonial Content */}
              <blockquote className="text-gray-700 text-lg leading-relaxed mb-6">
                "{testimonial.quote}"
              </blockquote>

              {/* Rating */}
              <div className="flex items-center gap-1 mb-4">
                {renderStars(testimonial.rating)}
                <span className="text-sm text-gray-600 mr-2">
                  {testimonial.rating} {t('testimonials.outOf5')}
                </span>
              </div>

              {/* Author Info */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold text-lg">
                    {testimonial.author.charAt(0)}
                  </span>
                </div>
                <div>
                  <div className="font-semibold text-gray-900">
                    {testimonial.author}
                  </div>
                  <div className="text-sm text-gray-600">
                    {testimonial.role}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* View All Button */}
        <div className="text-center mt-12">
          <button className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-semibold transition-colors duration-200">
            {t('testimonials.viewAll')}
            <Icon name="chevron-left" className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

// Social Proof Component
export function SocialProof() {
  const t = useTranslations();

  const companies = [
    {
      name: t('socialProof.companies.company1'),
      logo: 'university',
    },
    {
      name: t('socialProof.companies.company2'),
      logo: 'building',
    },
    {
      name: t('socialProof.companies.company3'),
      logo: 'cpu',
    },
    {
      name: t('socialProof.companies.company4'),
      logo: 'code',
    },
  ];

  return (
    <section className="py-12 bg-white border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-8">
          <p className="text-lg font-medium text-gray-600">
            {t('socialProof.title')}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {companies.map((company, index) => (
            <div
              key={index}
              className="flex flex-col items-center justify-center py-4 grayscale hover:grayscale-0 transition-all duration-300"
            >
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-3">
                <Icon name={company.logo as any} className="w-6 h-6 text-gray-600" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-gray-700 leading-tight">
                  {company.name}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}