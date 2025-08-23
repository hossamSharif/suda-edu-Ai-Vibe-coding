'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import GuestConversionModal from './GuestConversionModal';
import Icon from '@/components/ui/Icon';

interface GuestDataBannerProps {
  className?: string;
}

export default function GuestDataBanner({ className = '' }: GuestDataBannerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  
  const { isGuest, hasGuestData, getGuestSessionSummary } = useAuth();

  // Only show for guest users who have data
  if (!isGuest || !hasGuestData || !isVisible) {
    return null;
  }

  const guestSummary = getGuestSessionSummary();

  const handleDismiss = () => {
    setIsVisible(false);
    // Store dismissal in localStorage for session
    localStorage.setItem('guest_banner_dismissed', 'true');
  };

  const handleCreateAccount = () => {
    setIsModalOpen(true);
  };

  return (
    <>
      <div className={`bg-gradient-to-r from-blue-500 to-blue-600 text-white ${className}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center space-x-3 space-x-reverse">
              <div className="flex-shrink-0">
                <Icon name="info" size="md" className="text-blue-100" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">
                  لديك بيانات تعليمية محفوظة مؤقتاً
                </p>
                <p className="text-xs text-blue-100 mt-1">
                  {guestSummary.courseCount > 0 && `${guestSummary.courseCount} دورة • `}
                  {guestSummary.notesCount > 0 && `${guestSummary.notesCount} ملاحظة • `}
                  {guestSummary.bookmarksCount > 0 && `${guestSummary.bookmarksCount} إشارة مرجعية`}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 space-x-reverse">
              <button
                onClick={handleCreateAccount}
                className="bg-white text-blue-600 px-4 py-1.5 rounded-md text-sm font-medium hover:bg-blue-50 transition-colors duration-200"
              >
                إنشاء حساب
              </button>
              <button
                onClick={handleDismiss}
                className="text-blue-100 hover:text-white p-1"
                aria-label="إخفاء الإشعار"
              >
                <Icon name="x" size="sm" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <GuestConversionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          setIsVisible(false);
        }}
      />
    </>
  );
}