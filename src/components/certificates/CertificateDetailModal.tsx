'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';

interface Certificate {
  id: string;
  courseId: string;
  courseName: string;
  courseCategoryName: string;
  organizationName: string;
  organizationLogo?: string;
  certificateNumber: string;
  recipientName: string;
  issuedAt: Date;
  expiresAt?: Date;
  language: 'ar' | 'en' | 'es' | 'fr';
  verificationCode: string;
  qrCodeUrl: string;
  pdfUrl: string;
  examScore: number;
  examPassed: boolean;
  completionDate: Date;
  certificateType: 'completion' | 'achievement' | 'professional';
  skillsEarned: string[];
  creditsEarned?: number;
}

interface CertificateDetailModalProps {
  certificate: Certificate;
  isOpen: boolean;
  onClose: () => void;
  onDownload: (certificate: Certificate) => void;
  onVerify: (certificate: Certificate) => void;
  onShare: (certificate: Certificate) => void;
}

export default function CertificateDetailModal({ 
  certificate, 
  isOpen, 
  onClose, 
  onDownload, 
  onVerify, 
  onShare 
}: CertificateDetailModalProps) {
  const t = useTranslations();

  if (!isOpen) return null;

  const getCertificateTypeLabel = (type: Certificate['certificateType']) => {
    const labels = {
      completion: t('certificates.completion'),
      achievement: t('certificates.achievement'),
      professional: t('certificates.professional')
    };
    return labels[type];
  };

  const getCertificateTypeBadge = (type: Certificate['certificateType']) => {
    const badges = {
      completion: 'bg-blue-100 text-blue-800 border-blue-200',
      achievement: 'bg-green-100 text-green-800 border-green-200',
      professional: 'bg-purple-100 text-purple-800 border-purple-200'
    };

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${badges[type]}`}>
        {getCertificateTypeLabel(type)}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {t('certificates.certificateDetails')}
            </h2>
            <p className="text-gray-600 mt-1">{certificate.courseName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <Icon name="x" className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Certificate Preview */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {t('certificates.viewCertificate')}
              </h3>
              
              {/* Certificate Preview Card */}
              <div className="bg-gradient-to-br from-blue-50 to-purple-50 border-2 border-gray-200 rounded-lg p-8 text-center">
                <div className="mb-6">
                  {certificate.organizationLogo ? (
                    <img 
                      src={certificate.organizationLogo} 
                      alt={certificate.organizationName}
                      className="h-16 mx-auto mb-4"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-gray-200 rounded-lg mx-auto mb-4 flex items-center justify-center">
                      <Icon name="building" className="w-8 h-8 text-gray-400" />
                    </div>
                  )}
                  <h4 className="text-xl font-bold text-gray-900 mb-2">
                    شهادة إتمام
                  </h4>
                  <p className="text-gray-600">{certificate.organizationName}</p>
                </div>

                <div className="mb-6">
                  <p className="text-gray-700 mb-2">نشهد بأن</p>
                  <h5 className="text-2xl font-bold text-blue-600 mb-2">
                    {certificate.recipientName}
                  </h5>
                  <p className="text-gray-700 mb-2">قد أكمل بنجاح دورة</p>
                  <h6 className="text-lg font-semibold text-gray-900 mb-4">
                    {certificate.courseName}
                  </h6>
                </div>

                <div className="flex justify-between items-center text-sm text-gray-600 border-t pt-4">
                  <div>
                    <p>تاريخ الإصدار:</p>
                    <p className="font-medium">{certificate.issuedAt.toLocaleDateString('ar-SA')}</p>
                  </div>
                  <div className="text-center">
                    <p>رقم الشهادة:</p>
                    <p className="font-mono">{certificate.certificateNumber}</p>
                  </div>
                  <div className="text-right">
                    <p>النتيجة:</p>
                    <p className="font-medium text-green-600">{certificate.examScore}%</p>
                  </div>
                </div>

                {/* QR Code */}
                <div className="mt-6 flex justify-center">
                  <div className="p-2 bg-white rounded-lg border">
                    <div className="w-16 h-16 bg-gray-200 flex items-center justify-center">
                      <Icon name="qr-code" className="w-8 h-8 text-gray-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  onClick={() => onDownload(certificate)}
                  className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg font-medium transition-colors"
                >
                  <Icon name="download" className="w-4 h-4" />
                  {t('certificates.download')}
                </button>
                <button
                  onClick={() => onShare(certificate)}
                  className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg font-medium transition-colors"
                >
                  <Icon name="share" className="w-4 h-4" />
                  {t('certificates.share')}
                </button>
              </div>
            </div>

            {/* Right Column - Certificate Details */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                تفاصيل الشهادة
              </h3>

              <div className="space-y-6">
                {/* Basic Information */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-3">معلومات أساسية</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">نوع الشهادة:</span>
                      <div>{getCertificateTypeBadge(certificate.certificateType)}</div>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">رقم الشهادة:</span>
                      <span className="font-mono text-gray-900">{certificate.certificateNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">رمز التحقق:</span>
                      <span className="font-mono text-blue-600">{certificate.verificationCode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">اللغة:</span>
                      <span className="text-gray-900">
                        {certificate.language === 'ar' ? 'العربية' : 'English'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Dates */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-3">التواريخ المهمة</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">تاريخ إكمال الدورة:</span>
                      <span className="text-gray-900">
                        {certificate.completionDate.toLocaleDateString('ar-SA')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">تاريخ إصدار الشهادة:</span>
                      <span className="text-gray-900">
                        {certificate.issuedAt.toLocaleDateString('ar-SA')}
                      </span>
                    </div>
                    {certificate.expiresAt && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">تاريخ انتهاء الصلاحية:</span>
                        <span className={`${
                          certificate.expiresAt > new Date() 
                            ? 'text-green-600' 
                            : 'text-red-600'
                        }`}>
                          {certificate.expiresAt.toLocaleDateString('ar-SA')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Academic Information */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-3">المعلومات الأكاديمية</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">درجة الامتحان:</span>
                      <span className={`font-semibold ${
                        certificate.examScore >= 90 ? 'text-green-600' :
                        certificate.examScore >= 80 ? 'text-blue-600' :
                        certificate.examScore >= 70 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {certificate.examScore}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">حالة الاجتياز:</span>
                      <span className={`font-medium ${
                        certificate.examPassed ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {certificate.examPassed ? 'نجح' : 'لم ينجح'}
                      </span>
                    </div>
                    {certificate.creditsEarned && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">الوحدات المكتسبة:</span>
                        <span className="font-semibold text-blue-600">
                          {certificate.creditsEarned}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-600">فئة الدورة:</span>
                      <span className="text-gray-900">{certificate.courseCategoryName}</span>
                    </div>
                  </div>
                </div>

                {/* Skills */}
                {certificate.skillsEarned && certificate.skillsEarned.length > 0 && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-3">
                      المهارات المكتسبة ({certificate.skillsEarned.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {certificate.skillsEarned.map((skill, index) => (
                        <span
                          key={index}
                          className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Verification */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Icon name="shield-check" className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-900 mb-2">
                        {t('certificates.digitalBadge')}
                      </h4>
                      <p className="text-blue-800 text-sm mb-3">
                        يمكن للآخرين التحقق من صحة هذه الشهادة باستخدام رمز التحقق أو رمز الاستجابة السريعة.
                      </p>
                      <button
                        onClick={() => onVerify(certificate)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                      >
                        <Icon name="external-link" className="w-4 h-4 inline ml-2" />
                        التحقق من الشهادة
                      </button>
                    </div>
                  </div>
                </div>

                {/* LinkedIn Integration */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Icon name="linkedin" className="w-5 h-5 text-green-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-green-900 mb-2">
                        {t('certificates.addToLinkedIn')}
                      </h4>
                      <p className="text-green-800 text-sm mb-3">
                        أضف هذه الشهادة إلى ملفك الشخصي على LinkedIn لتعزيز سيرتك المهنية.
                      </p>
                      <button
                        onClick={() => {
                          // LinkedIn share integration would go here
                          window.open(
                            `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.origin + '/verify-certificate?code=' + certificate.verificationCode)}`,
                            '_blank'
                          );
                        }}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                      >
                        <Icon name="external-link" className="w-4 h-4 inline ml-2" />
                        {t('certificates.addToProfile')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}