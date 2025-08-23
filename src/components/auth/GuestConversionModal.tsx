'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useTranslations } from 'next-intl';
import Icon from '@/components/ui/Icon';

interface GuestConversionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function GuestConversionModal({ isOpen, onClose, onSuccess }: GuestConversionModalProps) {
  const [step, setStep] = useState<'preview' | 'form' | 'success'>('preview');
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    language: 'AR' as 'AR' | 'EN' | 'ES' | 'FR',
  });

  const { convertGuestToUser, isLoading, getGuestSessionSummary } = useAuth();
  const t = useTranslations('auth');

  const guestSummary = getGuestSessionSummary();

  if (!isOpen) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.name || !formData.email || !formData.password) {
      setError('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('كلمات المرور غير متطابقة');
      return;
    }

    if (formData.password.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }

    try {
      const result = await convertGuestToUser(
        formData.name,
        formData.email,
        formData.password,
        formData.language
      );

      if (result.success) {
        setStep('success');
        setTimeout(() => {
          onClose();
          onSuccess?.();
        }, 3000);
      } else {
        setError(result.error || 'فشل في إنشاء الحساب');
      }
    } catch (error) {
      console.error('Conversion error:', error);
      setError('حدث خطأ أثناء إنشاء الحساب. يرجى المحاولة مرة أخرى.');
    }
  };

  const renderPreviewStep = () => (
    <div className="text-center">
      <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
        <Icon name="user-plus" size="md" className="text-blue-600" />
      </div>
      
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        احفظ تقدمك!
      </h3>
      
      <p className="text-sm text-gray-500 mb-6">
        لديك بيانات تعليمية قيمة. أنشئ حساباً لحفظ تقدمك والوصول إليه من أي مكان.
      </p>

      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <h4 className="text-sm font-medium text-gray-900 mb-3">ما سيتم حفظه:</h4>
        <div className="space-y-2 text-sm text-gray-600">
          {guestSummary.courseCount > 0 && (
            <div className="flex items-center">
              <Icon name="book-open" size="sm" className="ml-2 text-blue-500" />
              <span>{guestSummary.courseCount} دورة مسجلة</span>
            </div>
          )}
          {guestSummary.notesCount > 0 && (
            <div className="flex items-center">
              <Icon name="sticky-note" size="sm" className="ml-2 text-yellow-500" />
              <span>{guestSummary.notesCount} ملاحظة</span>
            </div>
          )}
          {guestSummary.bookmarksCount > 0 && (
            <div className="flex items-center">
              <Icon name="bookmark" size="sm" className="ml-2 text-purple-500" />
              <span>{guestSummary.bookmarksCount} إشارة مرجعية</span>
            </div>
          )}
          {guestSummary.progressSummary?.length > 0 && (
            <div className="flex items-center">
              <Icon name="chart-bar" size="sm" className="ml-2 text-green-500" />
              <span>تقدم في الدروس</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex space-x-3 space-x-reverse">
        <button
          onClick={() => setStep('form')}
          className="flex-1 bg-blue-600 text-white py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          إنشاء حساب
        </button>
        <button
          onClick={onClose}
          className="flex-1 bg-white text-gray-700 py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          ربما لاحقاً
        </button>
      </div>
    </div>
  );

  const renderFormStep = () => (
    <div>
      <div className="mb-6">
        <button
          onClick={() => setStep('preview')}
          className="flex items-center text-sm text-gray-500 hover:text-gray-700"
        >
          <Icon name="arrow-right" size="sm" className="ml-1" />
          العودة
        </button>
      </div>

      <h3 className="text-lg font-medium text-gray-900 mb-6 text-center">
        إنشاء حساب جديد
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
            الاسم الكامل
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="أدخل اسمك الكامل"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            البريد الإلكتروني
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="أدخل بريدك الإلكتروني"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
            كلمة المرور
          </label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleInputChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="أدخل كلمة مرور قوية"
          />
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
            تأكيد كلمة المرور
          </label>
          <input
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleInputChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="أعد إدخال كلمة المرور"
          />
        </div>

        <div>
          <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-1">
            اللغة المفضلة
          </label>
          <select
            id="language"
            name="language"
            value={formData.language}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="AR">العربية</option>
            <option value="EN">English</option>
            <option value="ES">Español</option>
            <option value="FR">Français</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <div className="flex items-center">
              <Icon name="loader-2" size="sm" className="animate-spin ml-2" />
              جارٍ إنشاء الحساب...
            </div>
          ) : (
            'إنشاء حساب وحفظ البيانات'
          )}
        </button>
      </form>
    </div>
  );

  const renderSuccessStep = () => (
    <div className="text-center">
      <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
        <Icon name="check" size="md" className="text-green-600" />
      </div>
      
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        تم إنشاء حسابك بنجاح!
      </h3>
      
      <p className="text-sm text-gray-500 mb-4">
        تم حفظ جميع بياناتك التعليمية. يمكنك الآن الوصول إليها من أي مكان.
      </p>

      <div className="bg-green-50 rounded-lg p-4 mb-6">
        <p className="text-sm text-green-700">
          سيتم توجيهك إلى لوحة التحكم خلال ثوانٍ...
        </p>
      </div>

      <div className="animate-pulse">
        <div className="h-2 bg-green-200 rounded-full overflow-hidden">
          <div className="h-full bg-green-600 rounded-full animate-progress"></div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        {step !== 'success' && (
          <button
            onClick={onClose}
            className="absolute top-4 left-4 text-gray-400 hover:text-gray-600"
          >
            <Icon name="x" size="sm" />
          </button>
        )}

        {step === 'preview' && renderPreviewStep()}
        {step === 'form' && renderFormStep()}
        {step === 'success' && renderSuccessStep()}
      </div>
    </div>
  );
}