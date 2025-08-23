'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useAuth } from '@/lib/auth';
import guestSession from '@/lib/guest-session';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FileUpload } from '@/components/ui/FileUpload';
import { PaymentMethodCard } from './PaymentMethodCard';
import { StripePaymentForm } from './StripePaymentForm';

interface Course {
  id: string;
  titleAr: string;
  titleEn: string;
  price: number;
  currency: string;
}

interface EnrollmentFormProps {
  course: Course;
  locale: string;
}

type PaymentMethod = 'free' | 'stripe' | 'bank_transfer' | 'cash';

interface EnrollmentData {
  // Personal Information
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  
  // Payment Information
  paymentMethod: PaymentMethod;
  
  // Offline Payment Details
  bankReceipt?: File[];
  bankReceiptUrls?: string[];
  paymentNotes?: string;
  
  // Terms and Conditions
  agreeToTerms: boolean;
  subscribeToNewsletter: boolean;
}

export function EnrollmentForm({ course, locale }: EnrollmentFormProps) {
  const t = useTranslations();
  const { isAuthenticated } = useAuth();
  
  const [enrollmentData, setEnrollmentData] = useState<EnrollmentData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    country: 'SA',
    paymentMethod: course.price === 0 ? 'free' : 'stripe',
    agreeToTerms: false,
    subscribeToNewsletter: true,
  });

  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Personal Info, 2: Payment, 3: Confirmation
  const [errors, setErrors] = useState<Record<string, string>>({});

  const courseTitle = locale === 'ar' ? course.titleAr : course.titleEn;

  // Country options
  const countryOptions = [
    { value: 'SA', label: 'السعودية' },
    { value: 'SD', label: 'السودان' },
    { value: 'EG', label: 'مصر' },
    { value: 'AE', label: 'الإمارات' },
    { value: 'JO', label: 'الأردن' },
    { value: 'LB', label: 'لبنان' },
    { value: 'KW', label: 'الكويت' },
    { value: 'QA', label: 'قطر' },
    { value: 'OM', label: 'عمان' },
    { value: 'BH', label: 'البحرين' },
    { value: 'other', label: t('common.other') },
  ];

  const paymentMethods = [
    ...(course.price === 0 ? [{ id: 'free' as PaymentMethod, name: t('payment.free'), description: t('payment.freeDescription'), icon: 'gift' }] : []),
    ...(course.price > 0 ? [
      { id: 'stripe' as PaymentMethod, name: t('payment.creditCard'), description: t('payment.creditCardDescription'), icon: 'credit-card' },
      { id: 'bank_transfer' as PaymentMethod, name: t('payment.bankTransfer'), description: t('payment.bankTransferDescription'), icon: 'building-2' },
      { id: 'cash' as PaymentMethod, name: t('payment.cashPayment'), description: t('payment.cashPaymentDescription'), icon: 'banknote' },
    ] : []),
  ];

  const validateStep1 = () => {
    const newErrors: Record<string, string> = {};
    
    if (!enrollmentData.firstName.trim()) {
      newErrors.firstName = t('validation.required');
    }
    if (!enrollmentData.lastName.trim()) {
      newErrors.lastName = t('validation.required');
    }
    if (!enrollmentData.email.trim()) {
      newErrors.email = t('validation.required');
    } else if (!/\S+@\S+\.\S+/.test(enrollmentData.email)) {
      newErrors.email = t('validation.invalidEmail');
    }
    if (!enrollmentData.phone.trim()) {
      newErrors.phone = t('validation.required');
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors: Record<string, string> = {};
    
    if (!enrollmentData.agreeToTerms) {
      newErrors.agreeToTerms = t('validation.mustAgreeToTerms');
    }
    
    if (enrollmentData.paymentMethod === 'bank_transfer' || enrollmentData.paymentMethod === 'cash') {
      if (!enrollmentData.bankReceiptUrls || enrollmentData.bankReceiptUrls.length === 0) {
        newErrors.bankReceipt = t('validation.paymentProofRequired');
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof EnrollmentData, value: any) => {
    setEnrollmentData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  // File upload will be handled by the FileUpload component itself

  const handleNextStep = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      if (enrollmentData.paymentMethod === 'stripe') {
        // Handle Stripe payment
        handleStripePayment();
      } else {
        // Handle other payment methods
        handleEnrollment();
      }
    }
  };

  const handleStripePayment = async () => {
    setLoading(true);
    try {
      // Stripe payment logic will be implemented here
      console.log('Processing Stripe payment...');
      await new Promise(resolve => setTimeout(resolve, 2000)); // Mock delay
      handleEnrollment();
    } catch (error) {
      console.error('Stripe payment failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollment = async () => {
    setLoading(true);
    try {
      // Submit enrollment data to API
      console.log('Submitting enrollment:', enrollmentData);
      await new Promise(resolve => setTimeout(resolve, 2000)); // Mock API call
      
      // If user is not authenticated, track enrollment as guest
      if (!isAuthenticated) {
        guestSession.addEnrollment(course.id);
      }
      
      setStep(3); // Show confirmation
    } catch (error) {
      console.error('Enrollment failed:', error);
    } finally {
      setLoading(false);
    }
  };

  if (step === 3) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Icon name="check" className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          {t('enrollment.success')}
        </h2>
        <p className="text-gray-600 mb-6">
          {enrollmentData.paymentMethod === 'free' 
            ? t('enrollment.successFreeMessage')
            : enrollmentData.paymentMethod === 'stripe'
            ? t('enrollment.successPaidMessage')
            : t('enrollment.successOfflineMessage')
          }
        </p>
        <div className="space-y-3">
          <Button
            onClick={() => window.location.href = `/${locale}/courses/${course.id}/learn`}
            className="w-full"
          >
            {t('enrollment.startLearning')}
          </Button>
          <Button
            variant="outline"
            onClick={() => window.location.href = `/${locale}/dashboard`}
            className="w-full"
          >
            {t('enrollment.goToDashboard')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        <div className={`flex items-center ${step >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-400'
          }`}>
            1
          </div>
          <span className="mr-2 text-sm font-medium">
            {t('enrollment.personalInfo')}
          </span>
        </div>
        <div className="flex-1 h-px bg-gray-200 mx-4"></div>
        <div className={`flex items-center ${step >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-400'
          }`}>
            2
          </div>
          <span className="mr-2 text-sm font-medium">
            {t('enrollment.payment')}
          </span>
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-gray-900">
            {t('enrollment.personalInformation')}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label={t('user.firstName')}
              value={enrollmentData.firstName}
              onChange={(value) => handleInputChange('firstName', value)}
              error={errors.firstName}
              required
              placeholder={t('user.firstNamePlaceholder')}
            />
            <Input
              label={t('user.lastName')}
              value={enrollmentData.lastName}
              onChange={(value) => handleInputChange('lastName', value)}
              error={errors.lastName}
              required
              placeholder={t('user.lastNamePlaceholder')}
            />
          </div>

          <Input
            label={t('user.email')}
            type="email"
            value={enrollmentData.email}
            onChange={(value) => handleInputChange('email', value)}
            error={errors.email}
            required
            placeholder={t('user.emailPlaceholder')}
          />

          <Input
            label={t('user.phone')}
            type="tel"
            value={enrollmentData.phone}
            onChange={(value) => handleInputChange('phone', value)}
            error={errors.phone}
            required
            placeholder={t('user.phonePlaceholder')}
            dir="ltr"
          />

          <Select
            label={t('user.country')}
            options={countryOptions}
            value={enrollmentData.country}
            onChange={(value) => handleInputChange('country', value)}
            required
          />

          <Button
            onClick={handleNextStep}
            disabled={loading}
            className="w-full"
          >
            {t('common.next')}
          </Button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">
              {course.price === 0 ? t('enrollment.confirmEnrollment') : t('enrollment.paymentMethod')}
            </h2>
            <Button
              variant="ghost"
              onClick={() => setStep(1)}
              className="text-blue-600"
            >
              {t('common.back')}
            </Button>
          </div>

          {/* Payment Methods */}
          <div className="space-y-4">
            {paymentMethods.map((method) => (
              <PaymentMethodCard
                key={method.id}
                id={method.id}
                name={method.name}
                description={method.description}
                icon={method.icon}
                selected={enrollmentData.paymentMethod === method.id}
                onSelect={(id) => handleInputChange('paymentMethod', id)}
              />
            ))}
          </div>

          {/* Stripe Payment Form */}
          {enrollmentData.paymentMethod === 'stripe' && (
            <StripePaymentForm
              amount={course.price}
              currency={course.currency}
              onPaymentSuccess={handleEnrollment}
            />
          )}

          {/* Offline Payment Upload */}
          {(enrollmentData.paymentMethod === 'bank_transfer' || enrollmentData.paymentMethod === 'cash') && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">
                  {t('payment.offlineInstructions')}
                </h4>
                <div className="text-sm text-blue-800 space-y-1">
                  <p><strong>{t('payment.bankName')}:</strong> البنك الأهلي السعودي</p>
                  <p><strong>{t('payment.accountNumber')}:</strong> 1234567890</p>
                  <p><strong>{t('payment.accountName')}:</strong> منصة سودا التعليمية</p>
                  <p><strong>{t('payment.amount')}:</strong> {course.price} {course.currency}</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('payment.uploadReceipt')}
                  {errors.bankReceipt && <span className="text-red-500 ml-1">*</span>}
                </label>
                <FileUpload
                  bucket="payment-proofs"
                  maxFiles={3}
                  value={enrollmentData.bankReceiptUrls || []}
                  onChange={(urls) => handleInputChange('bankReceiptUrls', urls)}
                  helperText={t('payment.uploadReceiptHelper')}
                  className={errors.bankReceipt ? 'border-red-300' : ''}
                />
                {errors.bankReceipt && (
                  <p className="text-sm text-red-600 mt-1">{errors.bankReceipt}</p>
                )}
              </div>

              <Input
                label={t('payment.paymentNotes')}
                value={enrollmentData.paymentNotes || ''}
                onChange={(value) => handleInputChange('paymentNotes', value)}
                placeholder={t('payment.paymentNotesPlaceholder')}
                multiline
                rows={3}
              />
            </div>
          )}

          {/* Terms and Conditions */}
          <div className="space-y-4">
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={enrollmentData.agreeToTerms}
                onChange={(e) => handleInputChange('agreeToTerms', e.target.checked)}
                className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">
                {t('enrollment.agreeToTerms')}{' '}
                <a href="#" className="text-blue-600 hover:underline">
                  {t('legal.termsOfService')}
                </a>{' '}
                {t('common.and')}{' '}
                <a href="#" className="text-blue-600 hover:underline">
                  {t('legal.privacyPolicy')}
                </a>
              </span>
            </label>
            {errors.agreeToTerms && (
              <p className="text-sm text-red-600">{errors.agreeToTerms}</p>
            )}

            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={enrollmentData.subscribeToNewsletter}
                onChange={(e) => handleInputChange('subscribeToNewsletter', e.target.checked)}
                className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">
                {t('enrollment.subscribeToNewsletter')}
              </span>
            </label>
          </div>

          <Button
            onClick={handleNextStep}
            disabled={loading || !enrollmentData.agreeToTerms}
            isLoading={loading}
            className="w-full"
          >
            {course.price === 0 
              ? t('enrollment.enrollFree')
              : enrollmentData.paymentMethod === 'stripe'
              ? t('payment.processPayment')
              : t('enrollment.submitForReview')
            }
          </Button>
        </div>
      )}
    </div>
  );
}