import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import LearningAnalytics from './LearningAnalytics';

interface User {
  id: number;
  email: string;
  name: string;
  role: string;
}

interface DashboardContentProps {
  user: User;
  onLogout: () => void;
}

export function DashboardContent({ user, onLogout }: DashboardContentProps) {
  const t = useTranslations('dashboard');
  const params = useParams();
  const locale = (params?.locale as string) || 'ar';

  // Mock learning analytics data
  const mockAnalyticsStats = {
    currentStreak: 5,
    longestStreak: 23,
    totalStudyHours: 127,
    coursesCompleted: 3,
    coursesEnrolled: 8,
    certificatesEarned: 2,
    weeklyActivity: [
      { day: 'ج', studyTime: 45, active: true },
      { day: 'خ', studyTime: 60, active: true },
      { day: 'ج', studyTime: 30, active: true },
      { day: 'س', studyTime: 90, active: true },
      { day: 'أ', studyTime: 50, active: true },
      { day: 'ث', studyTime: 0, active: false },
      { day: 'ث', studyTime: 0, active: false },
    ],
    monthlyProgress: [
      { month: 'يناير', coursesCompleted: 1, studyHours: 32 },
      { month: 'فبراير', coursesCompleted: 2, studyHours: 45 },
      { month: 'مارس', coursesCompleted: 0, studyHours: 28 },
      { month: 'أبريل', coursesCompleted: 1, studyHours: 35 },
      { month: 'مايو', coursesCompleted: 2, studyHours: 52 },
      { month: 'يونيو', coursesCompleted: 3, studyHours: 67 },
    ],
    skillProgress: [
      { skill: 'البرمجة', level: 7, maxLevel: 10, color: 'bg-blue-500' },
      { skill: 'التصميم', level: 4, maxLevel: 10, color: 'bg-green-500' },
      { skill: 'إدارة المشاريع', level: 6, maxLevel: 10, color: 'bg-purple-500' },
      { skill: 'التسويق الرقمي', level: 3, maxLevel: 10, color: 'bg-orange-500' },
      { skill: 'تحليل البيانات', level: 5, maxLevel: 10, color: 'bg-pink-500' },
    ],
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">
              {t('title')}
            </h1>
            <div className="flex items-center gap-4">
              <Link
                href={`/${locale}/dashboard/examinations`}
                className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                امتحاناتي
              </Link>
              <Link
                href={`/${locale}/dashboard/certificates`}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 004.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                شهاداتي
              </Link>
              <Link
                href={`/${locale}/dashboard/profile`}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                الملف الشخصي
              </Link>
              <button
                onClick={onLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
              >
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {t('welcome')}, {user.name}!
            </h2>
            <p className="text-gray-600">
              مرحباً بك في منصة سودا التعليمية
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <StatCard
              title={t('myCourses')}
              value="5 دورات"
              icon={<BookIcon />}
              color="bg-blue-500"
            />
            <StatCard
              title={t('certificates')}
              value="2 شهادات"
              icon={<CertificateIcon />}
              color="bg-green-500"
            />
            <StatCard
              title={t('progress')}
              value="75%"
              icon={<ProgressIcon />}
              color="bg-yellow-500"
            />
          </div>

          <div className="mt-8 grid grid-cols-1 xl:grid-cols-3 gap-8">
            {/* Continue Learning Section */}
            <div className="xl:col-span-2">
              <div className="bg-white shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                    {t('continueLearning')}
                  </h3>
                  <div className="space-y-4">
                    <CourseProgress
                      title="دورة البرمجة بـ Python"
                      lesson="المحاضرة 5: المتغيرات والدوال"
                      progress={60}
                    />
                    <CourseProgress
                      title="أساسيات التصميم الجرافيكي"
                      lesson="المحاضرة 3: نظرية الألوان"
                      progress={30}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stats Sidebar */}
            <div className="xl:col-span-1">
              <div className="bg-white shadow rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">الإحصائيات السريعة</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">المسلسل الحالي</span>
                    <div className="flex items-center gap-1">
                      <span className="text-orange-600 font-bold text-xl">
                        {mockAnalyticsStats.currentStreak}
                      </span>
                      <span className="text-sm text-gray-500">أيام</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">ساعات الدراسة</span>
                    <span className="font-bold text-blue-600">
                      {mockAnalyticsStats.totalStudyHours}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">الشهادات</span>
                    <span className="font-bold text-purple-600">
                      {mockAnalyticsStats.certificatesEarned}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">معدل الإكمال</span>
                    <span className="font-bold text-green-600">
                      {Math.round((mockAnalyticsStats.coursesCompleted / mockAnalyticsStats.coursesEnrolled) * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Learning Analytics Section */}
          <div className="mt-8">
            <LearningAnalytics stats={mockAnalyticsStats} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Optimized components
function StatCard({ title, value, icon, color }: {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="p-5">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className={`w-8 h-8 ${color} rounded-md flex items-center justify-center`}>
              {icon}
            </div>
          </div>
          <div className="mr-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">
                {title}
              </dt>
              <dd className="text-lg font-medium text-gray-900">
                {value}
              </dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

function CourseProgress({ title, lesson, progress }: {
  title: string;
  lesson: string;
  progress: number;
}) {
  return (
    <div className="border rounded-lg p-4">
      <h4 className="font-medium text-gray-900">{title}</h4>
      <p className="text-gray-600 text-sm mt-1">{lesson}</p>
      <div className="mt-2">
        <div className="bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full" 
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-gray-500 mt-1">{progress}% مكتمل</p>
      </div>
    </div>
  );
}

// Optimized SVG icons as components for better tree-shaking
function BookIcon() {
  return (
    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}

function CertificateIcon() {
  return (
    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 004.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
    </svg>
  );
}

function ProgressIcon() {
  return (
    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  );
}