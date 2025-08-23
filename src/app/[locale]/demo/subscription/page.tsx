import { SubscriptionPage } from '../../subscription/SubscriptionPage';

export default function DemoSubscriptionPage() {
  return (
    <SubscriptionPage
      courseId="demo-course-js-basics"
      // currentSubscriptionId="demo-subscription-123" // Uncomment to test with existing subscription
    />
  );
}

export async function generateMetadata() {
  return {
    title: 'عرض نظام الاشتراك - منصة سدى التعليمية',
    description: 'عرض توضيحي لنظام الاشتراك وخطط الدفع المختلفة',
  };
}