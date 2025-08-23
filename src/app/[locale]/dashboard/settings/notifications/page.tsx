import { Metadata } from 'next';
import { getTranslations, unstable_setRequestLocale } from 'next-intl/server';
import { PushNotificationManager } from '@/components/notifications/PushNotificationManager';
import { ClientPushNotificationHelpers } from '@/lib/push-notification-helpers';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'notifications' });

  return {
    title: t('settings'),
    description: t('settingsDescription'),
  };
}

/**
 * Notification Settings Page
 * Allows users to manage push notifications and test functionality
 */
export default async function NotificationSettingsPage({ params }: PageProps) {
  const { locale } = await params;
  unstable_setRequestLocale(locale);

  const t = await getTranslations('notifications');

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('settings')}</h1>
            <p className="text-gray-600 mt-2">{t('settingsDescription')}</p>
          </div>
        </div>
      </div>

      {/* Push Notification Manager */}
      <PushNotificationManager 
        className="bg-white rounded-lg shadow-sm"
      />

      {/* Notification Preferences */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('preferences')}</h2>
        <div className="space-y-4">
          
          {/* Examination Notifications */}
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">{t('examinationNotifications')}</h3>
              <p className="text-sm text-gray-500">{t('examinationNotificationsDescription')}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" defaultChecked className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Certificate Notifications */}
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">{t('certificateNotifications')}</h3>
              <p className="text-sm text-gray-500">{t('certificateNotificationsDescription')}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" defaultChecked className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Course Announcements */}
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">{t('courseAnnouncements')}</h3>
              <p className="text-sm text-gray-500">{t('courseAnnouncementsDescription')}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" defaultChecked className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Subscription Updates */}
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">{t('subscriptionUpdates')}</h3>
              <p className="text-sm text-gray-500">{t('subscriptionUpdatesDescription')}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" defaultChecked className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

        </div>
      </div>

      {/* Test Notifications */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('testNotifications')}</h2>
        <p className="text-gray-600 mb-4">{t('testNotificationsDescription')}</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => ClientPushNotificationHelpers.testNotification('examination')}
            className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-green-600 text-sm">📝</span>
            </div>
            <div className="text-left">
              <h3 className="font-medium text-gray-900">{t('testExamination')}</h3>
              <p className="text-sm text-gray-500">{t('testExaminationDescription')}</p>
            </div>
          </button>

          <button
            onClick={() => ClientPushNotificationHelpers.testNotification('certificate')}
            className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
              <span className="text-yellow-600 text-sm">🏆</span>
            </div>
            <div className="text-left">
              <h3 className="font-medium text-gray-900">{t('testCertificate')}</h3>
              <p className="text-sm text-gray-500">{t('testCertificateDescription')}</p>
            </div>
          </button>

          <button
            onClick={() => ClientPushNotificationHelpers.testNotification('subscription')}
            className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-blue-600 text-sm">🎓</span>
            </div>
            <div className="text-left">
              <h3 className="font-medium text-gray-900">{t('testSubscription')}</h3>
              <p className="text-sm text-gray-500">{t('testSubscriptionDescription')}</p>
            </div>
          </button>

          <button
            onClick={() => ClientPushNotificationHelpers.testNotification('announcement')}
            className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
              <span className="text-purple-600 text-sm">📢</span>
            </div>
            <div className="text-left">
              <h3 className="font-medium text-gray-900">{t('testAnnouncement')}</h3>
              <p className="text-sm text-gray-500">{t('testAnnouncementDescription')}</p>
            </div>
          </button>
        </div>
      </div>

      {/* Browser Support Information */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-blue-900 mb-2">{t('browserSupport')}</h2>
        <p className="text-blue-700 mb-4">{t('browserSupportDescription')}</p>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl mb-2">🌐</div>
            <h3 className="font-medium text-blue-900">Chrome</h3>
            <p className="text-sm text-blue-600">50+</p>
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">🦊</div>
            <h3 className="font-medium text-blue-900">Firefox</h3>
            <p className="text-sm text-blue-600">44+</p>
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">🧭</div>
            <h3 className="font-medium text-blue-900">Safari</h3>
            <p className="text-sm text-blue-600">16+</p>
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">🌍</div>
            <h3 className="font-medium text-blue-900">Edge</h3>
            <p className="text-sm text-blue-600">79+</p>
          </div>
        </div>
      </div>
    </div>
  );
}