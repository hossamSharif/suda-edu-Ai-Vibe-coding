'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { useParams, useSearchParams } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';

// Mock certificate data for verification
const mockCertificateDatabase = {
  'VER-ABC123XYZ': {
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
    examScore: 85,
    examPassed: true,
    completionDate: new Date('2024-01-15T11:15:00'),
    certificateType: 'completion' as const,
    skillsEarned: ['أساسيات Python', 'البرمجة الكائنية', 'معالجة البيانات'],
    creditsEarned: 3,
    isValid: true
  },
  'VER-DEF456UVW': {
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
    examScore: 78,
    examPassed: true,
    completionDate: new Date('2024-01-08T15:30:00'),
    certificateType: 'professional' as const,
    skillsEarned: ['إدارة المشاريع', 'تخطيط الموارد', 'إدارة المخاطر'],
    creditsEarned: 4,
    isValid: true
  }
};

interface VerificationResult {
  isValid: boolean;
  certificate?: typeof mockCertificateDatabase[keyof typeof mockCertificateDatabase];
  error?: string;
}

function CertificateVerificationContent() {
  const searchParams = useSearchParams();
  const params = useParams();
  const locale = (params?.locale as string) || 'ar';
  const t = useTranslations();
  
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Auto-verify if code is in URL
    const urlCode = searchParams?.get('code');
    if (urlCode) {
      setVerificationCode(urlCode);
      handleVerification(urlCode);
    }
  }, [searchParams]);

  const handleVerification = async (code?: string) => {
    const codeToVerify = code || verificationCode;
    if (!codeToVerify) return;

    setIsLoading(true);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const certificate = mockCertificateDatabase[codeToVerify as keyof typeof mockCertificateDatabase];
    
    if (certificate) {
      setVerificationResult({
        isValid: true,
        certificate
      });
    } else {
      setVerificationResult({
        isValid: false,
        error: 'لم يتم العثور على شهادة بهذا الرمز'
      });
    }
    
    setIsLoading(false);
  };

  const handleReset = () => {
    setVerificationCode('');
    setVerificationResult(null);
  };

  const getCertificateTypeLabel = (type: string) => {
    const labels = {
      completion: 'شهادة إتمام',
      achievement: 'شهادة إنجاز',
      professional: 'شهادة مهنية'
    };
    return labels[type as keyof typeof labels] || type;
  };

  const getCertificateTypeBadge = (type: string) => {
    const badges = {
      completion: 'bg-blue-100 text-blue-800 border-blue-200',
      achievement: 'bg-green-100 text-green-800 border-green-200',
      professional: 'bg-purple-100 text-purple-800 border-purple-200'
    };

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${badges[type as keyof typeof badges] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
        {getCertificateTypeLabel(type)}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4">
            <Icon name="shield-check" className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            التحقق من صحة الشهادة
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            أدخل رمز التحقق الموجود على الشهادة للتأكد من صحتها وصدورها من منصتنا التعليمية
          </p>
        </div>

        {!verificationResult && (
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <div className="max-w-md mx-auto">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                رمز التحقق
              </label>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.toUpperCase())}
                  placeholder="VER-ABC123XYZ"
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-center"
                  style={{ direction: 'ltr' }}
                />
                <button
                  onClick={() => handleVerification()}
                  disabled={!verificationCode || isLoading}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 flex items-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      جارٍ التحقق
                    </>
                  ) : (
                    <>
                      <Icon name="search" className="w-4 h-4" />
                      تحقق
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center">
                رمز التحقق يتكون من حروف وأرقام باللغة الإنجليزية
              </p>
            </div>
          </div>
        )}

        {/* Verification Result */}
        {verificationResult && (
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            {verificationResult.isValid ? (
              /* Valid Certificate */
              <div>
                {/* Success Header */}
                <div className="bg-green-50 border-b border-green-200 px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-full">
                      <Icon name="check-circle" className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-green-800">
                        شهادة صحيحة ومعتمدة ✓
                      </h2>
                      <p className="text-green-600">
                        تم التحقق من صحة الشهادة بنجاح
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-8">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Certificate Preview */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        معاينة الشهادة
                      </h3>
                      
                      <div className="bg-gradient-to-br from-blue-50 to-purple-50 border-2 border-gray-200 rounded-lg p-6 text-center">
                        <div className="mb-4">
                          {verificationResult.certificate?.organizationLogo ? (
                            <img 
                              src={verificationResult.certificate.organizationLogo} 
                              alt={verificationResult.certificate.organizationName}
                              className="h-12 mx-auto mb-3"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-gray-200 rounded-lg mx-auto mb-3 flex items-center justify-center">
                              <Icon name="building" className="w-6 h-6 text-gray-400" />
                            </div>
                          )}
                          <h4 className="text-lg font-bold text-gray-900 mb-1">
                            شهادة إتمام
                          </h4>
                          <p className="text-gray-600 text-sm">{verificationResult.certificate?.organizationName}</p>
                        </div>

                        <div className="mb-4">
                          <p className="text-gray-700 text-sm mb-1">نشهد بأن</p>
                          <h5 className="text-xl font-bold text-blue-600 mb-1">
                            {verificationResult.certificate?.recipientName}
                          </h5>
                          <p className="text-gray-700 text-sm mb-1">قد أكمل بنجاح دورة</p>
                          <h6 className="text-base font-semibold text-gray-900 mb-3">
                            {verificationResult.certificate?.courseName}
                          </h6>
                        </div>

                        <div className="flex justify-between items-center text-xs text-gray-600 border-t pt-3">
                          <div>
                            <p>تاريخ الإصدار:</p>
                            <p className="font-medium">{verificationResult.certificate?.issuedAt.toLocaleDateString('ar-SA')}</p>
                          </div>
                          <div className="text-center">
                            <p>رقم الشهادة:</p>
                            <p className="font-mono">{verificationResult.certificate?.certificateNumber}</p>
                          </div>
                          <div className="text-right">
                            <p>النتيجة:</p>
                            <p className="font-medium text-green-600">{verificationResult.certificate?.examScore}%</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Certificate Details */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        تفاصيل الشهادة
                      </h3>
                      
                      <div className="space-y-4">
                        <div className="bg-gray-50 rounded-lg p-4">
                          <h4 className="font-medium text-gray-900 mb-3">معلومات الشهادة</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">نوع الشهادة:</span>
                              <div>{getCertificateTypeBadge(verificationResult.certificate?.certificateType || '')}</div>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">رقم الشهادة:</span>
                              <span className="font-mono">{verificationResult.certificate?.certificateNumber}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">رمز التحقق:</span>
                              <span className="font-mono text-blue-600">{verificationResult.certificate?.verificationCode}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">تاريخ الإصدار:</span>
                              <span>{verificationResult.certificate?.issuedAt.toLocaleDateString('ar-SA')}</span>
                            </div>
                          </div>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4">
                          <h4 className="font-medium text-gray-900 mb-3">معلومات الحاصل على الشهادة</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">الاسم:</span>
                              <span className="font-medium">{verificationResult.certificate?.recipientName}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">الدورة التدريبية:</span>
                              <span>{verificationResult.certificate?.courseName}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">الفئة:</span>
                              <span>{verificationResult.certificate?.courseCategoryName}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">المؤسسة التعليمية:</span>
                              <span>{verificationResult.certificate?.organizationName}</span>
                            </div>
                          </div>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4">
                          <h4 className="font-medium text-gray-900 mb-3">نتائج الأداء</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">درجة الامتحان:</span>
                              <span className="font-semibold text-green-600">
                                {verificationResult.certificate?.examScore}%
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">حالة الاجتياز:</span>
                              <span className="font-medium text-green-600">نجح ✓</span>
                            </div>
                            {verificationResult.certificate?.creditsEarned && (
                              <div className="flex justify-between">
                                <span className="text-gray-600">الوحدات المكتسبة:</span>
                                <span className="font-semibold text-blue-600">
                                  {verificationResult.certificate.creditsEarned}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Skills */}
                        {verificationResult.certificate?.skillsEarned && verificationResult.certificate.skillsEarned.length > 0 && (
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h4 className="font-medium text-gray-900 mb-3">
                              المهارات المكتسبة
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {verificationResult.certificate.skillsEarned.map((skill, index) => (
                                <span
                                  key={index}
                                  className="bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-xs"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Verification Status */}
                  <div className="mt-8 bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <Icon name="shield-check" className="w-5 h-5 text-green-600" />
                      <div>
                        <h4 className="font-medium text-green-900">
                          شهادة معتمدة وصحيحة
                        </h4>
                        <p className="text-green-700 text-sm">
                          تم التحقق من هذه الشهادة وهي صادرة رسمياً من منصتنا التعليمية. 
                          يمكنك الوثوق في صحة المعلومات المدرجة أعلاه.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Invalid Certificate */
              <div>
                <div className="bg-red-50 border-b border-red-200 px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-full">
                      <Icon name="x-circle" className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-red-800">
                        شهادة غير صحيحة
                      </h2>
                      <p className="text-red-600">
                        لم يتم العثور على شهادة بهذا الرمز
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-8">
                  <div className="text-center">
                    <Icon name="search-x" className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      رمز التحقق غير صحيح
                    </h3>
                    <p className="text-gray-600 mb-6">
                      الرمز الذي أدخلته "{verificationCode}" غير موجود في قاعدة بياناتنا
                    </p>
                    
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                      <h4 className="font-medium text-yellow-800 mb-2">تأكد من:</h4>
                      <ul className="text-yellow-700 text-sm space-y-1">
                        <li>• كتابة الرمز بشكل صحيح (بدون مسافات إضافية)</li>
                        <li>• التأكد من أن الشهادة صادرة من منصتنا التعليمية</li>
                        <li>• أن الرمز لم يتم تعديله أو تغييره</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="bg-gray-50 px-8 py-4 flex justify-center">
              <button
                onClick={handleReset}
                className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition-colors"
              >
                <Icon name="rotate-ccw" className="w-4 h-4" />
                التحقق من شهادة أخرى
              </button>
            </div>
          </div>
        )}

        {/* Information Section */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            معلومات مهمة حول التحقق من الشهادات
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">كيفية العثور على رمز التحقق</h4>
              <ul className="text-gray-600 text-sm space-y-1">
                <li>• يوجد الرمز في أسفل الشهادة</li>
                <li>• قد يكون داخل رمز الاستجابة السريعة (QR)</li>
                <li>• يبدأ عادة بـ "VER-" متبوعاً بحروف وأرقام</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">صحة الشهادات</h4>
              <ul className="text-gray-600 text-sm space-y-1">
                <li>• جميع شهاداتنا محمية برموز تحقق فريدة</li>
                <li>• يتم تسجيل كل شهادة في قاعدة بياناتنا الآمنة</li>
                <li>• لا يمكن تزوير أو تعديل الشهادات المعتمدة</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CertificateVerificationPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">جارٍ تحميل صفحة التحقق...</p>
        </div>
      </div>
    }>
      <CertificateVerificationContent />
    </Suspense>
  );
}