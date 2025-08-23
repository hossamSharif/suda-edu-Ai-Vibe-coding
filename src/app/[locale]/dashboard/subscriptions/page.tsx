import React from 'react';
import { getTranslations } from 'next-intl/server';
import { SubscriptionList } from '@/components/features/subscription/SubscriptionList';
import { Icon } from '@/components/ui/Icon';

// Mock subscription data
const mockSubscriptions = [
  {
    id: 'sub-1',
    courseId: '1',
    courseName: 'أساسيات البرمجة بلغة Python',
    courseOrganization: 'جامعة السودان للعلوم والتكنولوجيا',
    subscriptionType: 'paid' as const,
    paymentMethod: 'bank_transfer' as const,
    paymentStatus: 'completed' as const,
    status: 'active' as const,
    amount: 299,
    currency: 'SAR',
    paymentProof: ['https://example.com/receipt1.pdf'],
    adminNotes: '',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-16'),
    approvedAt: new Date('2024-01-16'),
  },
  {
    id: 'sub-2',
    courseId: '2',
    courseName: 'تطوير تطبيقات الويب الحديثة',
    courseOrganization: 'معهد التقنية المتقدمة',
    subscriptionType: 'offline_payment' as const,
    paymentMethod: 'cash' as const,
    paymentStatus: 'pending' as const,
    status: 'under_review' as const,
    amount: 450,
    currency: 'SAR',
    paymentProof: ['https://example.com/receipt2.jpg'],
    adminNotes: '',
    createdAt: new Date('2024-01-20'),
    updatedAt: new Date('2024-01-20'),
  },
  {
    id: 'sub-3',
    courseId: '3',
    courseName: 'مقدمة في الذكاء الاصطناعي',
    courseOrganization: 'جامعة الملك سعود',
    subscriptionType: 'paid' as const,
    paymentMethod: 'stripe' as const,
    paymentStatus: 'failed' as const,
    status: 'rejected' as const,
    amount: 599,
    currency: 'SAR',
    adminNotes: 'فشل في عملية الدفع. يرجى إعادة المحاولة بطريقة دفع أخرى.',
    createdAt: new Date('2024-01-18'),
    updatedAt: new Date('2024-01-19'),
    rejectedAt: new Date('2024-01-19'),
  },
  {
    id: 'sub-4',
    courseId: '4',
    courseName: 'أساسيات تصميم المواقع',
    courseOrganization: 'كلية التقنية',
    subscriptionType: 'free' as const,
    paymentMethod: 'free' as const,
    paymentStatus: 'completed' as const,
    status: 'active' as const,
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-10'),
    approvedAt: new Date('2024-01-10'),
  },
];

interface SubscriptionsPageProps {
  params: Promise<{ locale: string }>;
}

export default async function SubscriptionsPage({ params }: SubscriptionsPageProps) {
  const { locale } = await params;
  const t = await getTranslations();

  const handleRetrySubscription = (subscriptionId: string) => {
    // This would normally handle retrying a subscription
    console.log('Retrying subscription:', subscriptionId);
    // Redirect to enrollment page or show retry form
  };

  const handleViewCourse = (courseId: string) => {
    // This would normally redirect to the course learning page
    console.log('Viewing course:', courseId);
    window.location.href = `/${locale}/courses/${courseId}/learn`;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Icon name="credit-card" className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">
              {t('navigation.subscriptions')}
            </h1>
          </div>
          <p className="text-lg text-gray-600">
            {t('subscription.manageSubscriptionsDescription')}
          </p>
        </div>

        {/* Subscription List */}
        <SubscriptionList
          subscriptions={mockSubscriptions}
          locale={locale}
          onRetrySubscription={handleRetrySubscription}
          onViewCourse={handleViewCourse}
        />
      </div>
    </div>
  );
}

// Metadata for SEO
export async function generateMetadata({ params }: SubscriptionsPageProps) {
  const resolvedParams = await params;
  const { locale } = resolvedParams;
  const t = await getTranslations();

  return {
    title: `${t('navigation.subscriptions')} | منصة سودا التعليمية`,
    description: t('subscription.manageSubscriptionsDescription'),
  };
}