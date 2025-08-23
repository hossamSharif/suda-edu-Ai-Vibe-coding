'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import Icon from '@/components/ui/Icon';

export default function VerifyEmailPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isVerified, setIsVerified] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [isResending, setIsResending] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations('auth');

  useEffect(() => {
    const tokenFromUrl = searchParams.get('token');
    const emailFromUrl = searchParams.get('email');
    
    if (tokenFromUrl) {
      setToken(tokenFromUrl);
      setEmail(emailFromUrl || '');
      verifyEmail(tokenFromUrl);
    } else {
      setIsLoading(false);
      setIsVerified(false);
      setError('رمز التحقق غير موجود');
    }
  }, [searchParams]);

  const verifyEmail = async (verificationToken: string) => {
    setIsLoading(true);
    try {
      // In a real implementation, this would call the API to verify the email
      await new Promise(resolve => setTimeout(resolve, 2000)); // Mock API call
      
      // For now, we'll simulate success based on token existence
      if (verificationToken) {
        setIsVerified(true);
        // Redirect to dashboard after 3 seconds
        setTimeout(() => {
          router.push('/dashboard?message=email_verified');
        }, 3000);
      } else {
        setIsVerified(false);
        setError('رمز التحقق غير صالح');
      }
    } catch (error: any) {
      console.error('Email verification error:', error);
      setIsVerified(false);
      setError(error.message || 'فشل في التحقق من البريد الإلكتروني');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email) {
      setError('لا يمكن إعادة إرسال رسالة التحقق بدون عنوان بريد إلكتروني');
      return;
    }

    setIsResending(true);
    setError('');
    try {
      // In a real implementation, this would call the API to resend verification email
      await new Promise(resolve => setTimeout(resolve, 2000)); // Mock API call
      
      // Show success message
      setError(''); // Clear any previous errors
      alert('تم إرسال رسالة التحقق مرة أخرى. يرجى فحص بريدك الإلكتروني.');
    } catch (error: any) {
      console.error('Resend verification error:', error);
      setError(error.message || 'فشل في إعادة إرسال رسالة التحقق');
    } finally {
      setIsResending(false);
    }
  };

  // Show loading while verifying
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="flex justify-center mb-6">
            <Icon name="loader-2" size="xl" className="text-blue-600 animate-spin" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            جارٍ التحقق من بريدك الإلكتروني...
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            يرجى الانتظار بينما نتحقق من صحة الرابط
          </p>
        </div>
      </div>
    );
  }

  // Show success page
  if (isVerified === true) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <Icon name="check-circle" size="xl" className="text-green-600" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
            تم التحقق بنجاح!
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            تم تأكيد بريدك الإلكتروني. حسابك الآن مفعل بالكامل
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="bg-green-50 border border-green-200 rounded-md p-4 mb-6">
              <div className="flex">
                <Icon name="check-circle" size="md" className="text-green-400 flex-shrink-0" />
                <div className="mr-3">
                  <h3 className="text-sm font-medium text-green-800">
                    تم تفعيل حسابك
                  </h3>
                  <div className="mt-2 text-sm text-green-700">
                    <p>
                      مرحباً بك في منصة سودا التعليمية! يمكنك الآن الوصول إلى جميع الميزات.
                    </p>
                    {email && (
                      <p className="mt-1 font-medium">
                        البريد المفعل: {email}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <Link
                href="/dashboard"
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                الانتقال إلى لوحة التحكم
              </Link>
              
              <Link
                href="/courses"
                className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                تصفح الدورات
              </Link>
            </div>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                سيتم توجيهك تلقائياً إلى لوحة التحكم خلال ثوانٍ...
              </p>
              <div className="mt-2">
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full animate-progress"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show error page
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <Icon name="alert-triangle" size="xl" className="text-red-600" />
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
          فشل في التحقق
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          حدث خطأ أثناء التحقق من بريدك الإلكتروني
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="flex">
              <Icon name="alert-circle" size="md" className="text-red-400 flex-shrink-0" />
              <div className="mr-3">
                <h3 className="text-sm font-medium text-red-800">
                  لم يتم التحقق من البريد الإلكتروني
                </h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>
                    {error || 'الرابط غير صالح أو منتهي الصلاحية. يرجى المحاولة مرة أخرى.'}
                  </p>
                  {email && (
                    <p className="mt-1">
                      البريد الإلكتروني: {email}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {email && (
              <button
                onClick={handleResendVerification}
                disabled={isResending}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isResending ? (
                  <div className="flex items-center">
                    <Icon name="loader-2" size="sm" className="animate-spin ml-2" />
                    جارٍ الإرسال...
                  </div>
                ) : (
                  'إعادة إرسال رسالة التحقق'
                )}
              </button>
            )}
            
            <Link
              href="/login"
              className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              العودة إلى تسجيل الدخول
            </Link>

            <Link
              href="/register"
              className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              إنشاء حساب جديد
            </Link>
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500">
              بحاجة لمساعدة؟{' '}
              <Link href="/contact" className="text-blue-600 hover:text-blue-500">
                اتصل بنا
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}