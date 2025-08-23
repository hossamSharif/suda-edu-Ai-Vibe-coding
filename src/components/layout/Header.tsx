'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import GuestDataBanner from '@/components/auth/GuestDataBanner';

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout, isAuthenticated } = useAuth();
  const t = useTranslations('navigation');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const toggleLanguage = () => {
    const newLocale = locale === 'ar' ? 'en' : 'ar';
    // Remove current locale from pathname if it exists
    const pathWithoutLocale = pathname.replace(`/${locale}`, '') || '/';
    const newPath = `/${newLocale}${pathWithoutLocale}`;
    router.push(newPath);
  };

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  // Handle escape key to close mobile menu
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isMenuOpen) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isMenuOpen]);

  const navigation = [
    { name: t('home'), href: '/' },
    { name: t('courses'), href: '/courses' },
    { name: t('categories'), href: '/categories' },
    { name: t('about'), href: '/about' },
    { name: t('contact'), href: '/contact' },
  ];

  return (
    <>
      <GuestDataBanner />
      <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/" className="flex items-center focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg sm:text-xl">س</span>
              </div>
              <span className="mr-2 sm:mr-3 text-lg sm:text-xl font-bold text-gray-900 hidden xs:block">
                منصة سودا التعليمية
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-reverse space-x-8">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Right side actions */}
          <div className="hidden md:flex items-center space-x-reverse space-x-4">
            {/* Language Switch */}
            <button
              onClick={toggleLanguage}
              className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={`التبديل إلى ${locale === 'ar' ? 'الإنجليزية' : 'العربية'}`}
            >
              {locale === 'ar' ? 'EN' : 'عربي'}
            </button>

            {/* Auth buttons */}
            {user ? (
              <div className="flex items-center space-x-reverse space-x-4">
                <Link
                  href="/dashboard"
                  prefetch
                  className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {t('dashboard')}
                </Link>
                <span className="text-gray-700 text-sm">مرحباً، {user.name}</span>
                <button
                  onClick={handleLogout}
                  className="bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-red-700"
                >
                  {t('logout')}
                </button>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  prefetch
                  className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {t('login')}
                </Link>
                <Link
                  href="/register"
                  prefetch
                  className="bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {t('register')}
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-gray-700 hover:text-blue-600 p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={isMenuOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-menu"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {isMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="md:hidden" id="mobile-menu">
            <div className="px-2 pt-2 pb-3 space-y-1 bg-white border-t border-gray-200" role="menu">
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-gray-700 hover:text-blue-600 hover:bg-gray-50 block px-3 py-2 rounded-md text-base font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 text-right"
                  onClick={() => setIsMenuOpen(false)}
                  role="menuitem"
                >
                  {item.name}
                </Link>
              ))}
              
              <div className="border-t border-gray-200 pt-3 mt-3">
                <button
                  onClick={toggleLanguage}
                  className="text-gray-500 hover:text-gray-700 block px-3 py-2 rounded-md text-base font-medium w-full text-right transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-label={`التبديل إلى ${locale === 'ar' ? 'الإنجليزية' : 'العربية'}`}
                >
                  {locale === 'ar' ? 'English' : 'عربي'}
                </button>
                {user ? (
                  <>
                    <div className="text-gray-700 block px-3 py-2 text-base font-medium text-right">
                      مرحباً، {user.name}
                    </div>
                    <Link
                      href="/dashboard"
                      className="text-gray-700 hover:text-blue-600 hover:bg-gray-50 block px-3 py-2 rounded-md text-base font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 text-right"
                      onClick={() => setIsMenuOpen(false)}
                      role="menuitem"
                    >
                      {t('dashboard')}
                    </Link>
                    <button
                      onClick={() => {
                        handleLogout();
                        setIsMenuOpen(false);
                      }}
                      className="bg-red-600 text-white hover:bg-red-700 block px-3 py-2 rounded-md text-base font-medium mx-3 my-2 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-red-700 w-full"
                      role="menuitem"
                    >
                      {t('logout')}
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="text-gray-700 hover:text-blue-600 hover:bg-gray-50 block px-3 py-2 rounded-md text-base font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 text-right"
                      onClick={() => setIsMenuOpen(false)}
                      role="menuitem"
                    >
                      {t('login')}
                    </Link>
                    <Link
                      href="/register"
                      className="bg-blue-600 text-white hover:bg-blue-700 block px-3 py-2 rounded-md text-base font-medium mx-3 my-2 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700"
                      onClick={() => setIsMenuOpen(false)}
                      role="menuitem"
                    >
                      {t('register')}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
    </>
  );
}