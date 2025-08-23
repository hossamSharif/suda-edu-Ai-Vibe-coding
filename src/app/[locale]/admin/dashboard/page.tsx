'use client';

import { useAdmin, withAdminAuth, AdminOnly } from '@/lib/admin-auth';
import { useState } from 'react';
import { 
  BookOpen, 
  Users, 
  GraduationCap, 
  DollarSign, 
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  BarChart3,
  FileText,
  Shield,
  Award
} from 'lucide-react';

// Mock dashboard data
const DASHBOARD_STATS = {
  totalUsers: 1234,
  totalCourses: 45,
  activeCourses: 38,
  pendingApprovals: 7,
  totalRevenue: 125000,
  monthlyRevenue: 28000,
  pendingEvaluations: 156,
  certificatesIssued: 342,
  completionRate: 78.5,
  userGrowth: 12.3,
};

const RECENT_ACTIVITIES = [
  { id: 1, type: 'course_approval', message: 'New course "Advanced React" submitted for approval', time: '2 hours ago' },
  { id: 2, type: 'evaluation', message: '23 exam submissions pending evaluation', time: '4 hours ago' },
  { id: 3, type: 'user_registration', message: '15 new users registered today', time: '6 hours ago' },
  { id: 4, type: 'payment', message: 'Payment of $1,200 received for premium subscriptions', time: '8 hours ago' },
];

const NAVIGATION_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3, href: '/admin/dashboard' },
  { id: 'courses', label: 'Course Management', icon: BookOpen, href: '/admin/courses' },
  { id: 'users', label: 'User Management', icon: Users, href: '/admin/users' },
  { id: 'evaluations', label: 'Evaluation Queue', icon: GraduationCap, href: '/admin/evaluations' },
  { id: 'subscriptions', label: 'Subscriptions', icon: DollarSign, href: '/admin/subscriptions' },
  { id: 'certificates', label: 'Certificates', icon: Award, href: '/admin/certificates' },
  { id: 'reviews', label: 'Review Moderation', icon: FileText, href: '/admin/reviews' },
  { id: 'settings', label: 'Settings', icon: Settings, href: '/admin/settings' },
];

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  trend?: { value: number; isPositive: boolean };
  color: 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'indigo';
}

function StatsCard({ title, value, icon: Icon, trend, color }: StatsCardProps) {
  const colorClasses = {
    blue: 'bg-blue-500 text-blue-100',
    green: 'bg-green-500 text-green-100',
    yellow: 'bg-yellow-500 text-yellow-100',
    red: 'bg-red-500 text-red-100',
    purple: 'bg-purple-500 text-purple-100',
    indigo: 'bg-indigo-500 text-indigo-100',
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center">
        <div className={`p-3 rounded-full ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div className="ml-4 flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <div className="flex items-baseline">
            <p className="text-2xl font-semibold text-gray-900">{value}</p>
            {trend && (
              <p className={`ml-2 text-sm ${trend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
                {trend.isPositive ? '+' : '-'}{Math.abs(trend.value)}%
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const { adminUser, logout } = useAdmin();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('dashboard');

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'block' : 'hidden'} fixed inset-0 z-40 lg:relative lg:block lg:w-64 bg-gray-900`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between p-4 border-b border-gray-800">
            <div className="flex items-center">
              <Shield className="w-8 h-8 text-blue-400" />
              <span className="ml-2 text-xl font-bold text-white">Admin Panel</span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-gray-400 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Admin Info */}
          <div className="p-4 border-b border-gray-800">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white font-medium">
                  {adminUser?.name?.charAt(0) || 'A'}
                </span>
              </div>
              <div className="ml-3">
                <p className="text-white font-medium">{adminUser?.name}</p>
                <p className="text-gray-400 text-sm">{adminUser?.role}</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4">
            <ul className="space-y-2">
              {NAVIGATION_ITEMS.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => setActiveNav(item.id)}
                    className={`w-full flex items-center px-3 py-2 rounded-md text-left ${
                      activeNav === item.id
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                    }`}
                  >
                    <item.icon className="w-5 h-5 mr-3" />
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Logout */}
          <div className="p-4 border-t border-gray-800">
            <button
              onClick={logout}
              className="w-full flex items-center px-3 py-2 text-gray-300 hover:bg-gray-800 hover:text-white rounded-md"
            >
              <LogOut className="w-5 h-5 mr-3" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm border-b">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden text-gray-500 hover:text-gray-700"
              >
                <Menu className="w-6 h-6" />
              </button>
              <h1 className="text-2xl font-bold text-gray-900 ml-4 lg:ml-0">Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <button className="text-gray-400 hover:text-gray-600 relative">
                <Bell className="w-6 h-6" />
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  3
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatsCard
              title="Total Users"
              value={DASHBOARD_STATS.totalUsers.toLocaleString()}
              icon={Users}
              trend={{ value: DASHBOARD_STATS.userGrowth, isPositive: true }}
              color="blue"
            />
            <StatsCard
              title="Active Courses"
              value={DASHBOARD_STATS.activeCourses}
              icon={BookOpen}
              color="green"
            />
            <StatsCard
              title="Pending Evaluations"
              value={DASHBOARD_STATS.pendingEvaluations}
              icon={GraduationCap}
              color="yellow"
            />
            <StatsCard
              title="Monthly Revenue"
              value={`$${DASHBOARD_STATS.monthlyRevenue.toLocaleString()}`}
              icon={DollarSign}
              color="purple"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Activity */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b">
                <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
              </div>
              <div className="p-6">
                <ul className="space-y-4">
                  {RECENT_ACTIVITIES.map((activity) => (
                    <li key={activity.id} className="flex items-start">
                      <div className="flex-shrink-0 w-2 h-2 bg-blue-400 rounded-full mt-2"></div>
                      <div className="ml-3">
                        <p className="text-sm text-gray-900">{activity.message}</p>
                        <p className="text-xs text-gray-500">{activity.time}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b">
                <h3 className="text-lg font-medium text-gray-900">Quick Actions</h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 gap-4">
                  <AdminOnly requiredRole="ADMIN">
                    <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center hover:border-blue-500 hover:bg-blue-50 transition-colors">
                      <BookOpen className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <span className="text-sm text-gray-600">Approve Courses</span>
                    </button>
                  </AdminOnly>
                  
                  <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center hover:border-green-500 hover:bg-green-50 transition-colors">
                    <GraduationCap className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <span className="text-sm text-gray-600">Review Evaluations</span>
                  </button>
                  
                  <AdminOnly requiredRole="ADMIN">
                    <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center hover:border-purple-500 hover:bg-purple-50 transition-colors">
                      <Users className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <span className="text-sm text-gray-600">Manage Users</span>
                    </button>
                  </AdminOnly>
                  
                  <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center hover:border-yellow-500 hover:bg-yellow-50 transition-colors">
                    <FileText className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <span className="text-sm text-gray-600">Review Content</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* System Overview */}
          <div className="mt-8 bg-white rounded-lg shadow">
            <div className="p-6 border-b">
              <h3 className="text-lg font-medium text-gray-900">System Overview</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {DASHBOARD_STATS.completionRate}%
                  </div>
                  <div className="text-sm text-gray-500">Completion Rate</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {DASHBOARD_STATS.certificatesIssued}
                  </div>
                  <div className="text-sm text-gray-500">Certificates Issued</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">
                    {DASHBOARD_STATS.pendingApprovals}
                  </div>
                  <div className="text-sm text-gray-500">Pending Approvals</div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-gray-600 bg-opacity-50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}
    </div>
  );
}

export default withAdminAuth(AdminDashboard);