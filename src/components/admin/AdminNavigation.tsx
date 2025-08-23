'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAdmin } from '@/lib/admin-auth';
import {
  Home,
  BookOpen,
  Users,
  Building2,
  FileText,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  GraduationCap,
  ClipboardCheck,
  Edit3
} from 'lucide-react';

export function AdminNavigation() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { adminUser, logout } = useAdmin();
  const pathname = usePathname();
  const router = useRouter();

  const navigation = [
    { name: 'لوحة التحكم', href: '/admin/dashboard', icon: Home },
    { name: 'إدارة المحتوى', href: '/admin/cms', icon: Edit3 },
    { name: 'إدارة الدورات', href: '/admin/courses', icon: BookOpen },
    { name: 'إدارة المستخدمين', href: '/admin/users', icon: Users },
    { name: 'المؤسسات', href: '/admin/organizations', icon: Building2 },
    { name: 'الاشتراكات', href: '/admin/subscriptions', icon: FileText },
    { name: 'طابور التقييم', href: '/admin/evaluations', icon: ClipboardCheck },
    { name: 'الشهادات', href: '/admin/certificates', icon: GraduationCap },
    { name: 'التقارير', href: '/admin/reports', icon: BarChart3 },
    { name: 'الإعدادات', href: '/admin/settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    router.push('/admin/login');
  };

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:bg-white lg:border-l lg:border-gray-200" dir="rtl">
        <div className="flex flex-col flex-grow pt-5 pb-4 overflow-y-auto">
          <div className="flex items-center flex-shrink-0 px-4">
            <div className="text-2xl font-bold text-blue-600">
              📚 SUDA EDU
            </div>
          </div>
          
          <div className="mt-5 flex-1 flex flex-col">
            <nav className="flex-1 px-2 pb-4 space-y-1">
              {navigation.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`${
                      active
                        ? 'bg-blue-100 text-blue-900'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    } group flex items-center px-2 py-2 text-sm font-medium rounded-md`}
                  >
                    <item.icon
                      className={`${
                        active ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'
                      } ml-3 h-6 w-6`}
                      aria-hidden="true"
                    />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>
          
          {/* User Profile Section */}
          <div className="flex-shrink-0 border-t border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-blue-500 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-white">
                    {adminUser?.name?.charAt(0) || 'A'}
                  </span>
                </div>
              </div>
              <div className="mr-3 flex-1">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {adminUser?.name || 'Admin User'}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {adminUser?.role === 'ADMIN' ? 'مدير النظام' : 'مدير المؤسسة'}
                </p>
              </div>
            </div>
            <div className="mt-3">
              <button
                onClick={handleLogout}
                className="w-full flex items-center px-2 py-2 text-sm font-medium text-gray-600 rounded-md hover:bg-gray-50 hover:text-gray-900"
              >
                <LogOut className="ml-3 h-5 w-5 text-gray-400" />
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Header */}
      <div className="lg:hidden">
        <div className="bg-white border-b border-gray-200 px-4 py-4 flex items-center justify-between" dir="rtl">
          <div className="flex items-center">
            <button
              type="button"
              className="text-gray-500 hover:text-gray-600 hover:bg-gray-100 p-2 rounded-md"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="mr-4 text-xl font-bold text-blue-600">
              📚 SUDA EDU
            </div>
          </div>
          <div className="flex items-center">
            <div className="h-8 w-8 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-white">
                {adminUser?.name?.charAt(0) || 'A'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 flex z-40 lg:hidden">
          <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setIsMobileMenuOpen(false)} />
          
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white" dir="rtl">
            <div className="absolute top-0 left-0 -mr-12 pt-2">
              <button
                type="button"
                className="mr-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <X className="h-6 w-6 text-white" />
              </button>
            </div>
            
            <div className="flex-1 h-0 pt-5 pb-4 overflow-y-auto">
              <div className="flex-shrink-0 flex items-center px-4">
                <div className="text-xl font-bold text-blue-600">
                  📚 SUDA EDU
                </div>
              </div>
              
              <nav className="mt-5 px-2 space-y-1">
                {navigation.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`${
                        active
                          ? 'bg-blue-100 text-blue-900'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      } group flex items-center px-2 py-2 text-base font-medium rounded-md`}
                    >
                      <item.icon
                        className={`${
                          active ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'
                        } ml-4 h-6 w-6`}
                        aria-hidden="true"
                      />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
            </div>
            
            <div className="flex-shrink-0 border-t border-gray-200 p-4">
              <div className="flex items-center mb-3">
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-white">
                      {adminUser?.name?.charAt(0) || 'A'}
                    </span>
                  </div>
                </div>
                <div className="mr-3">
                  <p className="text-base font-medium text-gray-900">
                    {adminUser?.name || 'Admin User'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {adminUser?.role === 'ADMIN' ? 'مدير النظام' : 'مدير المؤسسة'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center px-2 py-2 text-base font-medium text-gray-600 rounded-md hover:bg-gray-50 hover:text-gray-900"
              >
                <LogOut className="ml-3 h-6 w-6 text-gray-400" />
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main content offset for desktop sidebar */}
      <div className="lg:pl-64">
        {/* Content goes here */}
      </div>
    </>
  );
}