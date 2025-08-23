'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import CertificateDetailModal from '@/components/certificates/CertificateDetailModal';

// Mock certificate data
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

const mockCertificates: Certificate[] = [
  {
    id: 'cert-1',
    courseId: 'course-1',
    courseName: 'أساسيات البرمجة بلغة Python',
    courseCategoryName: 'البرمجة والتطوير',
    organizationName: 'جامعة السودان للعلوم والتكنولوجيا',
    organizationLogo: '/images/organizations/sust-logo.png',
    certificateNumber: 'CERT-PY-2024-001',
    recipientName: 'أحمد محمد علي',
    issuedAt: new Date('2024-01-16T14:30:00'),
    language: 'ar',
    verificationCode: 'VER-ABC123XYZ',
    qrCodeUrl: '/images/certificates/qr-code-1.png',
    pdfUrl: '/certificates/cert-py-001.pdf',
    examScore: 85,
    examPassed: true,
    completionDate: new Date('2024-01-15T11:15:00'),
    certificateType: 'completion',
    skillsEarned: ['أساسيات Python', 'البرمجة الكائنية', 'معالجة البيانات'],
    creditsEarned: 3
  },
  {
    id: 'cert-2',
    courseId: 'course-4',
    courseName: 'إدارة المشاريع الرقمية',
    courseCategoryName: 'إدارة الأعمال',
    organizationName: 'معهد التقنية المتقدمة',
    organizationLogo: '/images/organizations/ati-logo.png',
    certificateNumber: 'CERT-PM-2024-002',
    recipientName: 'أحمد محمد علي',
    issuedAt: new Date('2024-01-10T16:00:00'),
    language: 'ar',
    verificationCode: 'VER-DEF456UVW',
    qrCodeUrl: '/images/certificates/qr-code-2.png',
    pdfUrl: '/certificates/cert-pm-002.pdf',
    examScore: 78,
    examPassed: true,
    completionDate: new Date('2024-01-08T15:30:00'),
    certificateType: 'professional',
    skillsEarned: ['إدارة المشاريع', 'تخطيط الموارد', 'إدارة المخاطر'],
    creditsEarned: 4
  },
  {
    id: 'cert-3',
    courseId: 'course-6',
    courseName: 'التسويق الرقمي المتقدم',
    courseCategoryName: 'التسويق والمبيعات',
    organizationName: 'أكاديمية البرمجة',
    organizationLogo: '/images/organizations/prog-academy-logo.png',
    certificateNumber: 'CERT-DM-2023-045',
    recipientName: 'أحمد محمد علي',
    issuedAt: new Date('2023-12-20T10:15:00'),
    expiresAt: new Date('2025-12-20T10:15:00'),
    language: 'ar',
    verificationCode: 'VER-GHI789RST',
    qrCodeUrl: '/images/certificates/qr-code-3.png',
    pdfUrl: '/certificates/cert-dm-045.pdf',
    examScore: 92,
    examPassed: true,
    completionDate: new Date('2023-12-18T14:45:00'),
    certificateType: 'achievement',
    skillsEarned: ['SEO', 'إعلانات جوجل', 'تحليل البيانات التسويقية', 'التسويق عبر وسائل التواصل الاجتماعي'],
    creditsEarned: 5
  }
];

export default function CertificatesPage() {
  const params = useParams();
  const locale = (params?.locale as string) || 'ar';
  const t = useTranslations();

  const [selectedFilter, setSelectedFilter] = useState<'all' | Certificate['certificateType']>('all');
  const [selectedOrganization, setSelectedOrganization] = useState<string>('all');
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  const handleViewCertificate = (certificate: Certificate) => {
    setSelectedCertificate(certificate);
    setIsModalOpen(true);
  };

  const handleDownloadCertificate = (certificate: Certificate) => {
    // In a real application, this would trigger a download from the server
    const link = document.createElement('a');
    link.href = certificate.pdfUrl;
    link.download = `certificate-${certificate.certificateNumber}.pdf`;
    link.click();
  };

  const handleVerifyCertificate = (certificate: Certificate) => {
    // Open verification portal in new tab
    const verificationUrl = `/${locale}/verify-certificate?code=${certificate.verificationCode}`;
    window.open(verificationUrl, '_blank');
  };

  const handleShareCertificate = (certificate: Certificate) => {
    if (navigator.share) {
      navigator.share({
        title: t('certificates.shareTitle'),
        text: t('certificates.shareText', { courseName: certificate.courseName }),
        url: `${window.location.origin}/verify-certificate?code=${certificate.verificationCode}`
      });
    } else {
      // Fallback to copying to clipboard
      const shareUrl = `${window.location.origin}/verify-certificate?code=${certificate.verificationCode}`;
      navigator.clipboard.writeText(shareUrl).then(() => {
        alert(t('certificates.linkCopied'));
      });
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedCertificate(null);
  };

  // Filter certificates
  const filteredCertificates = mockCertificates.filter(cert => {
    const typeMatch = selectedFilter === 'all' || cert.certificateType === selectedFilter;
    const orgMatch = selectedOrganization === 'all' || cert.organizationName === selectedOrganization;
    return typeMatch && orgMatch;
  });

  // Get unique organizations for filter
  const uniqueOrganizations = Array.from(new Set(mockCertificates.map(cert => cert.organizationName)));

  // Statistics
  const stats = {
    total: mockCertificates.length,
    completion: mockCertificates.filter(c => c.certificateType === 'completion').length,
    achievement: mockCertificates.filter(c => c.certificateType === 'achievement').length,
    professional: mockCertificates.filter(c => c.certificateType === 'professional').length,
    totalCredits: mockCertificates.reduce((acc, cert) => acc + (cert.creditsEarned || 0), 0)
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <Link
                href={`/${locale}/dashboard`}
                className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium mb-2"
              >
                <Icon name="arrow-right" className="w-4 h-4 ml-2" />
                {t('certificates.backToDashboard')}
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">
                {t('certificates.myCertificates')}
              </h1>
              <p className="text-gray-600 mt-1">
                {t('certificates.manageCertificates')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Icon name="award" className="w-6 h-6 text-blue-600" />
              </div>
              <div className="mr-4">
                <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
                <div className="text-sm text-gray-600">{t('certificates.totalCertificates')}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <Icon name="star" className="w-6 h-6 text-green-600" />
              </div>
              <div className="mr-4">
                <div className="text-2xl font-bold text-gray-900">{stats.achievement}</div>
                <div className="text-sm text-gray-600">{t('certificates.achievementCertificates')}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Icon name="briefcase" className="w-6 h-6 text-purple-600" />
              </div>
              <div className="mr-4">
                <div className="text-2xl font-bold text-gray-900">{stats.professional}</div>
                <div className="text-sm text-gray-600">{t('certificates.professionalCertificates')}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-orange-100 rounded-lg">
                <Icon name="book-open" className="w-6 h-6 text-orange-600" />
              </div>
              <div className="mr-4">
                <div className="text-2xl font-bold text-gray-900">{stats.totalCredits}</div>
                <div className="text-sm text-gray-600">{t('certificates.totalCredits')}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('certificates.filterCertificates')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('certificates.certificateType')}
              </label>
              <select
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">{t('certificates.allTypes')}</option>
                <option value="completion">{t('certificates.completion')}</option>
                <option value="achievement">{t('certificates.achievement')}</option>
                <option value="professional">{t('certificates.professional')}</option>
              </select>
            </div>

            {/* Organization Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('certificates.organization')}
              </label>
              <select
                value={selectedOrganization}
                onChange={(e) => setSelectedOrganization(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">{t('certificates.allOrganizations')}</option>
                {uniqueOrganizations.map((org) => (
                  <option key={org} value={org}>
                    {org}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Certificates Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCertificates.map((certificate) => (
            <div key={certificate.id} className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden">
              {/* Certificate Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
                <div className="flex items-center justify-between mb-4">
                  {getCertificateTypeBadge(certificate.certificateType)}
                  <Icon name="award" className="w-8 h-8 text-white/80" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{certificate.courseName}</h3>
                <p className="text-white/90 text-sm">{certificate.organizationName}</p>
              </div>

              {/* Certificate Content */}
              <div className="p-6">
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">{t('certificates.certificateNumber')}:</span>
                    <span className="font-mono text-gray-900">{certificate.certificateNumber}</span>
                  </div>
                  
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">{t('certificates.issuedDate')}:</span>
                    <span className="text-gray-900">
                      {certificate.issuedAt.toLocaleDateString('ar-SA')}
                    </span>
                  </div>
                  
                  {certificate.expiresAt && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">{t('certificates.expiresAt')}:</span>
                      <span className="text-gray-900">
                        {certificate.expiresAt.toLocaleDateString('ar-SA')}
                      </span>
                    </div>
                  )}
                  
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">{t('certificates.examScore')}:</span>
                    <span className="font-semibold text-green-600">{certificate.examScore}%</span>
                  </div>

                  {certificate.creditsEarned && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">{t('certificates.creditsEarned')}:</span>
                      <span className="font-semibold text-blue-600">{certificate.creditsEarned}</span>
                    </div>
                  )}
                </div>

                {/* Skills Earned */}
                {certificate.skillsEarned && certificate.skillsEarned.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">{t('certificates.skillsEarned')}:</h4>
                    <div className="flex flex-wrap gap-2">
                      {certificate.skillsEarned.slice(0, 3).map((skill, index) => (
                        <span
                          key={index}
                          className="bg-gray-100 text-gray-800 px-2 py-1 rounded-md text-xs"
                        >
                          {skill}
                        </span>
                      ))}
                      {certificate.skillsEarned.length > 3 && (
                        <span className="text-gray-500 text-xs">
                          +{certificate.skillsEarned.length - 3} {t('certificates.moreSkills')}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleViewCertificate(certificate)}
                    className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                  >
                    <Icon name="eye" className="w-4 h-4" />
                    عرض التفاصيل
                  </button>
                  
                  <button
                    onClick={() => handleDownloadCertificate(certificate)}
                    className="flex-1 flex items-center justify-center gap-2 border border-gray-300 hover:border-gray-400 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                  >
                    <Icon name="download" className="w-4 h-4" />
                    {t('certificates.download')}
                  </button>
                </div>

                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => handleVerifyCertificate(certificate)}
                    className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                  >
                    <Icon name="check-circle" className="w-4 h-4" />
                    {t('certificates.verify')}
                  </button>
                  
                  <button
                    onClick={() => handleShareCertificate(certificate)}
                    className="flex-1 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                  >
                    <Icon name="share" className="w-4 h-4" />
                    {t('certificates.share')}
                  </button>
                </div>
              </div>
            </div>
          ))}

          {filteredCertificates.length === 0 && (
            <div className="col-span-full">
              <div className="bg-white rounded-lg shadow-sm p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Icon name="award" className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {t('certificates.noCertificates')}
                </h3>
                <p className="text-gray-600 mb-4">
                  {t('certificates.noCertificatesDescription')}
                </p>
                <Link
                  href={`/${locale}/courses`}
                  className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200"
                >
                  <Icon name="book-open" className="w-4 h-4" />
                  {t('certificates.browseCourses')}
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Certificate Detail Modal */}
        {selectedCertificate && (
          <CertificateDetailModal
            certificate={selectedCertificate}
            isOpen={isModalOpen}
            onClose={closeModal}
            onDownload={handleDownloadCertificate}
            onVerify={handleVerifyCertificate}
            onShare={handleShareCertificate}
          />
        )}
      </div>
    </div>
  );
}