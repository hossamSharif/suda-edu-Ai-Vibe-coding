'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import Icon from '@/components/ui/Icon';

export default function AuthCallback() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState<string>('');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshSession } = useAuth();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const code = searchParams.get('code');
        const state = searchParams.get('state');

        // Check for access token in URL hash (implicit flow)
        const hash = window.location.hash;
        const accessToken = hash.match(/access_token=([^&]+)/)?.[1];
        
        if (!code && !accessToken) {
          setError('Missing authorization code or access token');
          setStatus('error');
          return;
        }

        // Handle OAuth callback through tRPC
        if (code) {
          // Authorization code flow
          const result = await api.auth.handleOAuthCallback.mutate({
            code,
            state: state || undefined,
          });
          
          if (result.user && result.session) {
            await refreshSession();
            setStatus('success');
            setTimeout(() => {
              router.push('/dashboard');
            }, 2000);
          } else {
            setError('Authentication failed');
            setStatus('error');
          }
        } else if (accessToken) {
          // Implicit flow - handle access token directly
          const result = await api.auth.handleImplicitOAuth.mutate({
            accessToken,
            tokenType: hash.match(/token_type=([^&]+)/)?.[1] || 'Bearer',
          });
          
          if (result.user && result.session) {
            await refreshSession();
            setStatus('success');
            setTimeout(() => {
              router.push('/dashboard');
            }, 2000);
          } else {
            setError('Authentication failed');
            setStatus('error');
          }
        }
      } catch (error: any) {
        console.error('OAuth callback error:', error);
        setError(error.message || 'Authentication failed');
        setStatus('error');
      }
    };

    handleCallback();
  }, [searchParams, router, refreshSession]);

  const handleRetry = () => {
    router.push('/login');
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="text-center">
              <Icon name="loader-2" size="lg" className="animate-spin mx-auto text-blue-600 mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                جارٍ تسجيل الدخول...
              </h2>
              <p className="text-gray-600">
                يرجى الانتظار بينما نقوم بتسجيل دخولك
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="text-center">
              <Icon name="check-circle" size="lg" className="mx-auto text-green-600 mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                تم تسجيل الدخول بنجاح!
              </h2>
              <p className="text-gray-600 mb-4">
                سيتم توجيهك إلى لوحة التحكم خلال ثوانٍ...
              </p>
              <div className="animate-pulse">
                <div className="h-2 bg-blue-200 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full animate-progress"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="text-center">
              <Icon name="x-circle" size="lg" className="mx-auto text-red-600 mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                فشل في تسجيل الدخول
              </h2>
              <p className="text-gray-600 mb-6">
                {error || 'حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.'}
              </p>
              <button
                onClick={handleRetry}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                العودة لتسجيل الدخول
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}