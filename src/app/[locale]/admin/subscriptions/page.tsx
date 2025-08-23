import { Suspense } from 'react';
import { Metadata } from 'next';
import { SubscriptionApprovalInterface } from './SubscriptionApprovalInterface';

export const metadata: Metadata = {
  title: 'إدارة الاشتراكات - Subscription Management',
  description: 'مراجعة واعتماد طلبات الاشتراك والدفعات التقليدية',
};

export default function SubscriptionManagementPage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">إدارة الاشتراكات</h1>
            <p className="text-gray-600 mt-1">
              مراجعة واعتماد طلبات الاشتراك والدفعات التقليدية
            </p>
          </div>
          <div className="flex items-center space-x-4 space-x-reverse">
            <div className="text-sm text-gray-500">
              آخر تحديث: {new Date().toLocaleDateString('ar-SA')}
            </div>
          </div>
        </div>
      </div>

      {/* Subscription Approval Interface */}
      <Suspense fallback={<SubscriptionSkeleton />}>
        <SubscriptionApprovalInterface />
      </Suspense>
    </div>
  );
}

function SubscriptionSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="bg-white p-6 rounded-lg shadow-sm border animate-pulse">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded w-48"></div>
              <div className="h-3 bg-gray-200 rounded w-32"></div>
            </div>
            <div className="flex space-x-2 space-x-reverse">
              <div className="h-8 bg-gray-200 rounded w-20"></div>
              <div className="h-8 bg-gray-200 rounded w-20"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}