'use client';

import React, { useState } from 'react';
import { 
  X, 
  Download, 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface PaymentProofViewerProps {
  fileUrl: string;
  fileName?: string;
  onClose: () => void;
  subscription?: {
    id: string;
    user_profiles?: {
      name: string;
      email: string;
    };
    courses?: {
      title: string;
    };
    amount?: number;
    currency?: string;
    payment_method: string;
    created_at: string;
  };
}

export function PaymentProofViewer({ 
  fileUrl, 
  fileName, 
  onClose, 
  subscription 
}: PaymentProofViewerProps) {
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 25, 300));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 25, 25));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);
  const handleReset = () => {
    setZoom(100);
    setRotation(0);
  };

  const downloadFile = () => {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName || 'payment-proof';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getFileType = (url: string) => {
    const extension = url.split('.').pop()?.toLowerCase();
    return extension;
  };

  const isImage = (url: string) => {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];
    return imageExtensions.includes(getFileType(url) || '');
  };

  const isPDF = (url: string) => {
    return getFileType(url) === 'pdf';
  };

  const formatAmount = (amount?: number, currency?: string) => {
    if (!amount) return 'غير محدد';
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: currency || 'SAR',
    }).format(amount);
  };

  const getPaymentMethodLabel = (method: string) => {
    const methods = {
      'BANK_TRANSFER': 'تحويل بنكي',
      'CASH': 'دفع نقدي',
      'STRIPE': 'بطاقة ائتمان',
    };
    return methods[method] || method;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg max-w-6xl max-h-[90vh] w-full mx-4 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center space-x-4 space-x-reverse">
            <FileText className="w-5 h-5 text-gray-500" />
            <div>
              <h3 className="text-lg font-medium text-gray-900">
                عرض إثبات الدفع
              </h3>
              {fileName && (
                <p className="text-sm text-gray-500">{fileName}</p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2 space-x-reverse">
            {isImage(fileUrl) && (
              <>
                <Button onClick={handleZoomOut} variant="outline" size="sm">
                  <ZoomOut className="w-4 h-4" />
                </Button>
                <span className="text-sm text-gray-600 px-2">{zoom}%</span>
                <Button onClick={handleZoomIn} variant="outline" size="sm">
                  <ZoomIn className="w-4 h-4" />
                </Button>
                <Button onClick={handleRotate} variant="outline" size="sm">
                  <RotateCw className="w-4 h-4" />
                </Button>
                <Button onClick={handleReset} variant="outline" size="sm">
                  إعادة تعيين
                </Button>
              </>
            )}
            
            <Button onClick={downloadFile} variant="outline" size="sm">
              <Download className="w-4 h-4 mr-1" />
              تحميل
            </Button>
            
            <Button onClick={onClose} variant="outline" size="sm">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Subscription Info */}
        {subscription && (
          <div className="p-4 bg-gray-50 border-b">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-700">الطالب:</span>
                <p className="text-gray-900">{subscription.user_profiles?.name}</p>
                <p className="text-gray-600">{subscription.user_profiles?.email}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">الدورة:</span>
                <p className="text-gray-900">{subscription.courses?.title}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">تفاصيل الدفع:</span>
                <p className="text-gray-900">
                  {formatAmount(subscription.amount, subscription.currency)}
                </p>
                <p className="text-gray-600">
                  {getPaymentMethodLabel(subscription.payment_method)}
                </p>
                <p className="text-gray-600">
                  {new Date(subscription.created_at).toLocaleDateString('ar-SA')}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* File Content */}
        <div className="flex-1 overflow-auto p-4">
          <div className="h-full flex items-center justify-center">
            {error ? (
              <div className="text-center">
                <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  خطأ في تحميل الملف
                </h3>
                <p className="text-gray-500 mb-4">
                  تعذر تحميل ملف إثبات الدفع
                </p>
                <Button onClick={downloadFile} variant="outline">
                  محاولة التحميل المباشر
                </Button>
              </div>
            ) : loading ? (
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-500">جاري تحميل الملف...</p>
              </div>
            ) : isImage(fileUrl) ? (
              <div className="max-w-full max-h-full overflow-auto">
                <img
                  src={fileUrl}
                  alt="إثبات الدفع"
                  className="max-w-full h-auto"
                  style={{
                    transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                    transformOrigin: 'center',
                    transition: 'transform 0.2s ease',
                  }}
                  onLoad={() => setLoading(false)}
                  onError={() => {
                    setLoading(false);
                    setError(true);
                  }}
                />
              </div>
            ) : isPDF(fileUrl) ? (
              <div className="w-full h-full">
                <iframe
                  src={fileUrl}
                  className="w-full h-full min-h-[500px] border rounded"
                  title="عرض ملف PDF"
                  onLoad={() => setLoading(false)}
                  onError={() => {
                    setLoading(false);
                    setError(true);
                  }}
                />
              </div>
            ) : (
              <div className="text-center">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  معاينة غير متاحة
                </h3>
                <p className="text-gray-500 mb-4">
                  نوع الملف غير مدعوم للمعاينة
                </p>
                <Button onClick={downloadFile}>
                  <Download className="w-4 h-4 mr-2" />
                  تحميل الملف
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Verification Checklist */}
        <div className="p-4 border-t bg-gray-50">
          <h4 className="font-medium text-gray-900 mb-3">قائمة التحقق من الدفع:</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex items-center space-x-2 space-x-reverse">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>وضوح الصورة والبيانات</span>
              </div>
              <div className="flex items-center space-x-2 space-x-reverse">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>تطابق المبلغ المدفوع</span>
              </div>
              <div className="flex items-center space-x-2 space-x-reverse">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>تاريخ الدفع صحيح</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center space-x-2 space-x-reverse">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>بيانات المرسل واضحة</span>
              </div>
              <div className="flex items-center space-x-2 space-x-reverse">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>رقم المرجع أو العملية</span>
              </div>
              <div className="flex items-center space-x-2 space-x-reverse">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>ختم أو توقيع البنك</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}