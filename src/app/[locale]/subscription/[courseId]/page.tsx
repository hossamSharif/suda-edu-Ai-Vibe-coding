import { SubscriptionPage } from '../SubscriptionPage';

interface PageProps {
  params: Promise<{
    locale: string;
    courseId: string;
  }>;
  searchParams: Promise<{
    subscription?: string;
  }>;
}

export default async function CourseSubscriptionPage({ 
  params, 
  searchParams 
}: PageProps) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;

  return (
    <SubscriptionPage
      courseId={resolvedParams.courseId}
      currentSubscriptionId={resolvedSearchParams.subscription}
    />
  );
}

export async function generateMetadata({ params }: PageProps) {
  const resolvedParams = await params;
  
  return {
    title: 'اشتراك في الدورة - منصة سدى التعليمية',
    description: 'اختر خطة الاشتراك المناسبة لك وابدأ رحلتك التعليمية معنا',
  };
}