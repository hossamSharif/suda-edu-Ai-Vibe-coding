'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';

interface VerificationResult {
  isValid: boolean;
  certificate?: {
    certificateNumber: string;
    recipientName: string;
    courseName: string;
    organizationName: string;
    issuedAt: string;
    expiresAt?: string;
    language: string;
  };
  verifiedAt?: string;
  error?: string;
}

export default function VerifyCertificatePage() {
  const searchParams = useSearchParams();
  const [verificationCode, setVerificationCode] = useState('');
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const code = searchParams.get('code');
    if (code) {
      setVerificationCode(code);
      handleVerification(code);
    }
  }, [searchParams]);

  const handleVerification = async (code?: string) => {
    const codeToVerify = code || verificationCode;
    if (!codeToVerify.trim()) {
      setResult({
        isValid: false,
        error: 'Please enter a verification code',
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.certificate.verifyCertificate.query({
        verificationCode: codeToVerify.trim(),
      });
      setResult(response);
    } catch (error) {
      setResult({
        isValid: false,
        error: 'Failed to verify certificate. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string, language: string) => {
    const date = new Date(dateString);
    const locale = language === 'AR' ? 'ar-SA' :
                  language === 'ES' ? 'es-ES' :
                  language === 'FR' ? 'fr-FR' : 'en-US';
    return date.toLocaleDateString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Certificate Verification
          </h1>
          <p className="text-gray-600">
            Enter the verification code to validate a certificate
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="mb-6">
            <label htmlFor="verification-code" className="block text-sm font-medium text-gray-700 mb-2">
              Verification Code
            </label>
            <div className="flex space-x-2">
              <input
                id="verification-code"
                type="text"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.toUpperCase())}
                placeholder="Enter verification code"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
                maxLength={20}
              />
              <button
                onClick={() => handleVerification()}
                disabled={isLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Verifying...' : 'Verify'}
              </button>
            </div>
          </div>

          {result && (
            <div className={`p-4 rounded-md ${
              result.isValid 
                ? 'bg-green-50 border border-green-200' 
                : 'bg-red-50 border border-red-200'
            }`}>
              {result.isValid && result.certificate ? (
                <div>
                  <div className="flex items-center mb-3">
                    <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="text-lg font-semibold text-green-800">
                      Certificate Verified ✓
                    </h3>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Certificate Number:</span>
                      <span className="ml-2 font-mono text-gray-900">{result.certificate.certificateNumber}</span>
                    </div>
                    
                    <div>
                      <span className="font-medium text-gray-700">Recipient:</span>
                      <span className="ml-2 text-gray-900">{result.certificate.recipientName}</span>
                    </div>
                    
                    <div>
                      <span className="font-medium text-gray-700">Course:</span>
                      <span className="ml-2 text-gray-900">{result.certificate.courseName}</span>
                    </div>
                    
                    <div>
                      <span className="font-medium text-gray-700">Organization:</span>
                      <span className="ml-2 text-gray-900">{result.certificate.organizationName}</span>
                    </div>
                    
                    <div>
                      <span className="font-medium text-gray-700">Issued Date:</span>
                      <span className="ml-2 text-gray-900">
                        {formatDate(result.certificate.issuedAt, result.certificate.language)}
                      </span>
                    </div>
                    
                    {result.certificate.expiresAt && (
                      <div>
                        <span className="font-medium text-gray-700">Expires:</span>
                        <span className="ml-2 text-gray-900">
                          {formatDate(result.certificate.expiresAt, result.certificate.language)}
                        </span>
                      </div>
                    )}
                    
                    <div className="pt-2 border-t border-green-200">
                      <span className="font-medium text-gray-700">Verified at:</span>
                      <span className="ml-2 text-gray-600 text-xs">
                        {result.verifiedAt && new Date(result.verifiedAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center mb-2">
                    <svg className="w-5 h-5 text-red-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="text-lg font-semibold text-red-800">
                      Verification Failed
                    </h3>
                  </div>
                  <p className="text-red-700 text-sm">
                    {result.error || 'Invalid verification code'}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-gray-200">
            <h4 className="text-sm font-medium text-gray-900 mb-2">How to verify:</h4>
            <ul className="text-xs text-gray-600 space-y-1">
              <li>• Find the verification code on your certificate</li>
              <li>• Enter the code in the field above</li>
              <li>• Valid certificates will show all details</li>
              <li>• Scan QR codes to verify automatically</li>
            </ul>
          </div>
        </div>

        <div className="text-center mt-8">
          <a
            href="/"
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            ← Back to Platform
          </a>
        </div>
      </div>
    </div>
  );
}