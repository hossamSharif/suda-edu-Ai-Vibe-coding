'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { 
  CreditCard, 
  Upload, 
  FileText, 
  AlertTriangle, 
  CheckCircle,
  Info,
  Download,
  Bank,
  Smartphone
} from 'lucide-react';
import { FileUpload } from '@/components/ui/FileUpload';
import StripePaymentForm from './StripePaymentForm';

interface PaymentFormProps {
  planType: 'PAID' | 'OFFLINE_PAYMENT';
  planPrice: number;
  planCurrency: string;
  planName: string;
  courseId: string;
  onSubmit: (paymentData: PaymentFormData) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
  className?: string;
}

export interface PaymentFormData {
  paymentMethod: 'stripe' | 'bank_transfer' | 'cash';
  paymentProofUrls?: string[];
  notes?: string;
  customerInfo: {
    name: string;
    email: string;
    phone?: string;
    nationalId?: string;
  };
}

export function PaymentForm({
  planType,
  planPrice,
  planCurrency,
  planName,
  courseId,
  onSubmit,
  onCancel,
  loading = false,
  className = ''
}: PaymentFormProps) {
  const t = useTranslations('payment');
  
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'bank_transfer' | 'cash'>(
    planType === 'PAID' ? 'stripe' : 'bank_transfer'
  );
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    nationalId: '',
    notes: ''
  });
  
  const [paymentProofUrls, setPaymentProofUrls] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showStripeForm, setShowStripeForm] = useState(false);

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(price);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = t('nameRequired');
    }

    if (!formData.email.trim()) {
      newErrors.email = t('emailRequired');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = t('emailInvalid');
    }

    if (planType === 'OFFLINE_PAYMENT') {
      if (paymentProofUrls.length === 0) {
        newErrors.paymentProof = t('paymentProofRequired');
      }

      if (paymentMethod === 'bank_transfer' && !formData.nationalId?.trim()) {
        newErrors.nationalId = t('nationalIdRequired');
      }
    }

    if (!agreedToTerms) {
      newErrors.terms = t('termsRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    // For Stripe payments, show the Stripe form instead of submitting
    if (paymentMethod === 'stripe') {
      setShowStripeForm(true);
      return;
    }

    const paymentData: PaymentFormData = {
      paymentMethod,
      paymentProofUrls: paymentMethod !== 'stripe' ? paymentProofUrls : undefined,
      notes: formData.notes || undefined,
      customerInfo: {
        name: formData.name,
        email: formData.email,
        phone: formData.phone || undefined,
        nationalId: formData.nationalId || undefined,
      }
    };

    await onSubmit(paymentData);
  };

  const handleStripeSuccess = (subscriptionId: string) => {
    // Call the parent's onSubmit with Stripe success data
    onSubmit({
      paymentMethod: 'stripe',
      customerInfo: {
        name: formData.name,
        email: formData.email,
        phone: formData.phone || undefined,
        nationalId: formData.nationalId || undefined,
      }
    });
  };

  const handleStripeCancel = () => {
    setShowStripeForm(false);
  };

  const handleFileUpload = async (files: File[]): Promise<string[]> => {
    // Mock file upload - in real implementation, this would upload to Supabase Storage
    console.log('Uploading payment proof files:', files);
    
    // Simulate upload delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock URLs - in real implementation, these would be actual storage URLs
    return files.map((file, index) => 
      `https://storage.supabase.co/payment-proofs/${courseId}-${Date.now()}-${index}.${file.name.split('.').pop()}`
    );
  };

  // Show Stripe payment form if Stripe is selected and user clicked proceed
  if (showStripeForm && paymentMethod === 'stripe') {
    return (
      <div className={`max-w-2xl mx-auto ${className}`}>
        <StripePaymentForm
          courseId={courseId}
          amount={planPrice * 100} // Convert to cents
          currency={planCurrency}
          courseName={planName}
          onSuccess={handleStripeSuccess}
          onCancel={handleStripeCancel}
        />
      </div>
    );
  }

  return (
    <div className={`max-w-2xl mx-auto bg-white rounded-2xl shadow-lg ${className}`} dir="rtl">
      <div className="p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {t('completePayment')}
          </h2>
          <p className="text-gray-600">
            {planName} - {formatPrice(planPrice, planCurrency)}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Payment Method Selection */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-900">
              {t('selectPaymentMethod')}
            </label>

            {planType === 'PAID' && (
              <div 
                onClick={() => setPaymentMethod('stripe')}
                className={`
                  p-4 border-2 rounded-lg cursor-pointer transition-all duration-200
                  ${paymentMethod === 'stripe' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="h-6 w-6 text-blue-600" />
                  <div>
                    <h3 className="font-medium text-gray-900">{t('creditCard')}</h3>
                    <p className="text-sm text-gray-600">{t('creditCardDescription')}</p>
                  </div>
                </div>
              </div>
            )}

            {planType === 'OFFLINE_PAYMENT' && (
              <>
                <div 
                  onClick={() => setPaymentMethod('bank_transfer')}
                  className={`
                    p-4 border-2 rounded-lg cursor-pointer transition-all duration-200
                    ${paymentMethod === 'bank_transfer' 
                      ? 'border-purple-500 bg-purple-50' 
                      : 'border-gray-200 hover:border-gray-300'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <Bank className="h-6 w-6 text-purple-600" />
                    <div>
                      <h3 className="font-medium text-gray-900">{t('bankTransfer')}</h3>
                      <p className="text-sm text-gray-600">{t('bankTransferDescription')}</p>
                    </div>
                  </div>
                </div>

                <div 
                  onClick={() => setPaymentMethod('cash')}
                  className={`
                    p-4 border-2 rounded-lg cursor-pointer transition-all duration-200
                    ${paymentMethod === 'cash' 
                      ? 'border-green-500 bg-green-50' 
                      : 'border-gray-200 hover:border-gray-300'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <Smartphone className="h-6 w-6 text-green-600" />
                    <div>
                      <h3 className="font-medium text-gray-900">{t('cashPayment')}</h3>
                      <p className="text-sm text-gray-600">{t('cashPaymentDescription')}</p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Customer Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
              {t('customerInformation')}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('fullName')} *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className={`
                    w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent
                    ${errors.name ? 'border-red-300' : 'border-gray-300'}
                  `}
                  placeholder={t('enterFullName')}
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('email')} *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  className={`
                    w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent
                    ${errors.email ? 'border-red-300' : 'border-gray-300'}
                  `}
                  placeholder={t('enterEmail')}
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('phoneNumber')}
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={t('enterPhoneNumber')}
                />
              </div>

              {paymentMethod === 'bank_transfer' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('nationalId')} *
                  </label>
                  <input
                    type="text"
                    value={formData.nationalId}
                    onChange={(e) => setFormData(prev => ({ ...prev, nationalId: e.target.value }))}
                    className={`
                      w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent
                      ${errors.nationalId ? 'border-red-300' : 'border-gray-300'}
                    `}
                    placeholder={t('enterNationalId')}
                  />
                  {errors.nationalId && (
                    <p className="mt-1 text-sm text-red-600">{errors.nationalId}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Bank Details for Offline Payment */}
          {planType === 'OFFLINE_PAYMENT' && paymentMethod === 'bank_transfer' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-900 mb-2">{t('bankDetails')}</h4>
                  <div className="text-sm text-blue-800 space-y-1">
                    <p><span className="font-medium">{t('bankName')}:</span> البنك الأهلي السعودي</p>
                    <p><span className="font-medium">{t('accountName')}:</span> منصة سدى التعليمية</p>
                    <p><span className="font-medium">{t('accountNumber')}:</span> 123456789012345</p>
                    <p><span className="font-medium">{t('iban')}:</span> SA44 1000 0012 3456 7890 1234</p>
                    <p><span className="font-medium">{t('amount')}:</span> {formatPrice(planPrice, planCurrency)}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Payment Proof Upload */}
          {planType === 'OFFLINE_PAYMENT' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('uploadPaymentProof')} *
                </label>
                <p className="text-xs text-gray-500 mb-3">
                  {t('uploadPaymentProofDescription')}
                </p>

                <FileUpload
                  label=""
                  accept="image/*,application/pdf"
                  maxSize={10 * 1024 * 1024} // 10MB
                  multiple
                  onUpload={handleFileUpload}
                  value={paymentProofUrls}
                  onChange={setPaymentProofUrls}
                  helperText={t('acceptedFormats')}
                />

                {errors.paymentProof && (
                  <p className="mt-1 text-sm text-red-600">{errors.paymentProof}</p>
                )}
              </div>
            </div>
          )}

          {/* Additional Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('additionalNotes')}
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder={t('enterAdditionalNotes')}
            />
          </div>

          {/* Terms and Conditions */}
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="terms"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="mt-1"
            />
            <label htmlFor="terms" className="text-sm text-gray-600">
              {t('agreeToTerms')}{' '}
              <a href="/terms" target="_blank" className="text-blue-600 hover:underline">
                {t('termsAndConditions')}
              </a>
              {' '}{t('and')}{' '}
              <a href="/privacy" target="_blank" className="text-blue-600 hover:underline">
                {t('privacyPolicy')}
              </a>
            </label>
          </div>
          {errors.terms && (
            <p className="text-sm text-red-600">{errors.terms}</p>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              {t('cancel')}
            </button>
            
            <button
              type="submit"
              disabled={loading || !agreedToTerms}
              className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  {t('processing')}
                </>
              ) : (
                <>
                  {paymentMethod === 'stripe' ? (
                    <CreditCard className="h-4 w-4" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {paymentMethod === 'stripe' ? t('proceedToPayment') : t('submitForReview')}
                </>
              )}
            </button>
          </div>
        </form>

        {/* Processing Info */}
        {planType === 'OFFLINE_PAYMENT' && (
          <div className="mt-6 bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
              <div className="text-sm text-amber-800">
                <p className="font-medium mb-1">{t('manualReviewRequired')}</p>
                <p>{t('manualReviewDescription')}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}