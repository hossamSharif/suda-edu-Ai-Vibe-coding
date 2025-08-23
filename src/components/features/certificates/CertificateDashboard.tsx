'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useTranslations } from 'next-intl';

interface Certificate {
  id: string;
  certificateNumber: string;
  recipientName: string;
  courseName: string;
  organizationName: string;
  issuedAt: string;
  expiresAt?: string;
  language: string;
  pdfUrl?: string;
  qrCodeUrl?: string;
  verificationCode: string;
  isExpired: boolean;
}

export default function CertificateDashboard() {
  const t = useTranslations('certificates');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');

  const { data: certificates, isLoading, refetch } = api.certificate.getMyCertificates.useQuery({
    language: selectedLanguage || undefined,
    courseId: selectedCourse || undefined,
  });

  const downloadCertificate = api.certificate.downloadCertificate.useMutation({
    onSuccess: (data) => {
      // Create a temporary link to download the certificate
      const link = document.createElement('a');
      link.href = data.downloadUrl;
      link.download = data.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
  });

  const shareCertificate = api.certificate.shareCertificate.useMutation({
    onSuccess: (data) => {
      // Open share URL in new window
      window.open(data.shareUrl, '_blank', 'width=600,height=400');
    },
  });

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

  const handleDownload = (certificateId: string) => {
    downloadCertificate.mutate({ certificateId });
  };

  const handleShare = (certificateId: string, platform: 'linkedin' | 'twitter' | 'facebook' | 'email') => {
    shareCertificate.mutate({ certificateId, platform });
  };

  const getLanguageFlag = (language: string) => {
    const flags = {
      AR: '🇸🇦',
      EN: '🇺🇸',
      ES: '🇪🇸',
      FR: '🇫🇷',
    };
    return flags[language as keyof typeof flags] || '🌐';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">{t('loading')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
          <p className="mt-1 text-sm text-gray-600">{t('description')}</p>
        </div>

        <div className="mt-4 sm:mt-0 flex space-x-3">
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">{t('allLanguages')}</option>
            <option value="AR">🇸🇦 العربية</option>
            <option value="EN">🇺🇸 English</option>
            <option value="ES">🇪🇸 Español</option>
            <option value="FR">🇫🇷 Français</option>
          </select>

          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          >
            {t('refresh')}
          </button>
        </div>
      </div>

      {!certificates || certificates.length === 0 ? (
        <div className="text-center py-12">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">{t('noCertificates')}</h3>
          <p className="mt-1 text-sm text-gray-500">{t('noCertificatesDescription')}</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {certificates.map((certificate) => (
            <CertificateCard
              key={certificate.id}
              certificate={certificate}
              onDownload={handleDownload}
              onShare={handleShare}
              formatDate={formatDate}
              getLanguageFlag={getLanguageFlag}
              t={t}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface CertificateCardProps {
  certificate: Certificate;
  onDownload: (id: string) => void;
  onShare: (id: string, platform: 'linkedin' | 'twitter' | 'facebook' | 'email') => void;
  formatDate: (date: string, language: string) => string;
  getLanguageFlag: (language: string) => string;
  t: (key: string) => string;
}

function CertificateCard({
  certificate,
  onDownload,
  onShare,
  formatDate,
  getLanguageFlag,
  t,
}: CertificateCardProps) {
  const [showShareMenu, setShowShareMenu] = useState(false);

  return (
    <div className={`bg-white rounded-lg shadow-lg border-l-4 overflow-hidden ${
      certificate.isExpired ? 'border-l-red-400' : 'border-l-green-400'
    }`}>
      <div className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-lg">{getLanguageFlag(certificate.language)}</span>
              <span className="text-xs font-mono text-gray-500">
                {certificate.certificateNumber}
              </span>
              {certificate.isExpired && (
                <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
                  {t('expired')}
                </span>
              )}
            </div>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {certificate.courseName}
            </h3>
            
            <p className="text-sm text-gray-600 mb-2">
              {certificate.organizationName}
            </p>
            
            <p className="text-xs text-gray-500">
              {t('issuedOn')}: {formatDate(certificate.issuedAt, certificate.language)}
            </p>
            
            {certificate.expiresAt && (
              <p className="text-xs text-gray-500">
                {t('expiresOn')}: {formatDate(certificate.expiresAt, certificate.language)}
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex space-x-2">
            <button
              onClick={() => onDownload(certificate.id)}
              className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {t('download')}
            </button>
            
            <div className="relative">
              <button
                onClick={() => setShowShareMenu(!showShareMenu)}
                className="px-3 py-1 bg-gray-600 text-white text-xs rounded hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                {t('share')}
              </button>
              
              {showShareMenu && (
                <div className="absolute right-0 mt-1 w-32 bg-white rounded-md shadow-lg border border-gray-200 z-10">
                  <div className="py-1">
                    {['linkedin', 'twitter', 'facebook', 'email'].map((platform) => (
                      <button
                        key={platform}
                        onClick={() => {
                          onShare(certificate.id, platform as any);
                          setShowShareMenu(false);
                        }}
                        className="block w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 capitalize"
                      >
                        {platform}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {certificate.qrCodeUrl && (
              <img
                src={certificate.qrCodeUrl}
                alt="QR Code"
                className="w-8 h-8"
                title={t('qrCodeTooltip')}
              />
            )}
            
            <div className="text-right">
              <p className="text-xs text-gray-500">{t('verificationCode')}:</p>
              <p className="text-xs font-mono text-gray-800">{certificate.verificationCode}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}