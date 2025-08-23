'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  userRole?: 'student' | 'admin' | 'instructor';
}

export default function Sidebar({ isOpen, onClose, userRole = 'student' }: SidebarProps) {
  const pathname = usePathname();

  const studentNavigation = [
    {
      name: 'لوحة التحكم',
      href: '/dashboard',
      icon: 'dashboard',
    },
    {
      name: 'دوراتي',
      href: '/dashboard/courses',
      icon: 'courses',
    },
    {
      name: 'الامتحانات',
      href: '/dashboard/exams',
      icon: 'exams',
    },
    {
      name: 'الشهادات',
      href: '/dashboard/certificates',
      icon: 'certificates',
    },
    {
      name: 'الملاحظات',
      href: '/dashboard/notes',
      icon: 'notes',
    },
    {
      name: 'التقدم',
      href: '/dashboard/progress',
      icon: 'progress',
    },
    {
      name: 'الملف الشخصي',
      href: '/dashboard/profile',
      icon: 'profile',
    },
    {
      name: 'الإعدادات',
      href: '/dashboard/settings',
      icon: 'settings',
    },
  ];

  const adminNavigation = [
    {
      name: 'لوحة الإدارة',
      href: '/admin',
      icon: 'dashboard',
    },
    {
      name: 'إدارة الدورات',
      href: '/admin/courses',
      icon: 'courses',
    },
    {
      name: 'إدارة المستخدمين',
      href: '/admin/users',
      icon: 'users',
    },
    {
      name: 'طابور التقييم',
      href: '/admin/evaluation-queue',
      icon: 'evaluation',
    },
    {
      name: 'بنك الأسئلة',
      href: '/admin/question-bank',
      icon: 'questions',
    },
    {
      name: 'الشهادات',
      href: '/admin/certificates',
      icon: 'certificates',
    },
    {
      name: 'المحتوى',
      href: '/admin/content',
      icon: 'content',
    },
    {
      name: 'التحليلات',
      href: '/admin/analytics',
      icon: 'analytics',
    },
    {
      name: 'الإعدادات',
      href: '/admin/settings',
      icon: 'settings',
    },
  ];

  const instructorNavigation = [
    {
      name: 'لوحة المدرس',
      href: '/instructor',
      icon: 'dashboard',
    },
    {
      name: 'دوراتي',
      href: '/instructor/courses',
      icon: 'courses',
    },
    {
      name: 'التقييمات',
      href: '/instructor/evaluations',
      icon: 'evaluation',
    },
    {
      name: 'الطلاب',
      href: '/instructor/students',
      icon: 'users',
    },
    {
      name: 'الإحصائيات',
      href: '/instructor/stats',
      icon: 'analytics',
    },
    {
      name: 'الملف الشخصي',
      href: '/instructor/profile',
      icon: 'profile',
    },
  ];

  const getNavigation = () => {
    switch (userRole) {
      case 'admin':
        return adminNavigation;
      case 'instructor':
        return instructorNavigation;
      default:
        return studentNavigation;
    }
  };

  const navigation = getNavigation();

  const getIcon = (iconName: string) => {
    const icons = {
      dashboard: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
      ),
      courses: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      ),
      exams: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      ),
      certificates: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      ),
      notes: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      ),
      progress: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      ),
      profile: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      ),
      settings: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      ),
      users: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
      ),
      evaluation: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
      ),
      questions: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      ),
      content: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14-4H5m14 8H5m14 4H5" />
      ),
      analytics: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      ),
    };

    return icons[iconName as keyof typeof icons] || icons.dashboard;
  };

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 right-0 z-50 h-full bg-white shadow-lg transform transition-transform duration-300 ease-in-out md:relative md:transform-none ${
          isOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'
        } w-64`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center ml-3">
              <span className="text-white font-bold text-sm">س</span>
            </div>
            <span className="font-semibold text-gray-900">
              {userRole === 'admin' && 'لوحة الإدارة'}
              {userRole === 'instructor' && 'لوحة المدرس'}
              {userRole === 'student' && 'لوحة الطالب'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-md md:hidden"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2 overflow-y-auto h-full pb-20">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
                onClick={onClose}
              >
                <svg
                  className={`ml-3 h-5 w-5 ${
                    isActive ? 'text-blue-500' : 'text-gray-400'
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  {getIcon(item.icon)}
                </svg>
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* User info at bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 bg-white">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center ml-3">
              <span className="text-gray-700 font-medium text-sm">أ</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                أحمد محمد
              </p>
              <p className="text-xs text-gray-500 truncate">
                {userRole === 'admin' && 'مدير النظام'}
                {userRole === 'instructor' && 'مدرس'}
                {userRole === 'student' && 'طالب'}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}