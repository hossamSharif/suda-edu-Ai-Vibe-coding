'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface StripePaymentFormProps {
  amount: number;
  currency: string;
  onPaymentSuccess: () => void;
}

interface CardData {
  cardNumber: string;
  expiryDate: string;
  cvc: string;
  holderName: string;
}

export function StripePaymentForm({ amount, currency, onPaymentSuccess }: StripePaymentFormProps) {
  const t = useTranslations();
  
  const [cardData, setCardData] = useState<CardData>({
    cardNumber: '',
    expiryDate: '',
    cvc: '',
    holderName: '',
  });
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
    }).format(price);
  };

  const formatCardNumber = (value: string) => {
    // Remove all non-numeric characters
    const numeric = value.replace(/\D/g, '');
    // Add spaces every 4 digits
    const formatted = numeric.replace(/(\d{4})(?=\d)/g, '$1 ');
    return formatted.substring(0, 19); // Max 16 digits + 3 spaces
  };

  const formatExpiryDate = (value: string) => {
    // Remove all non-numeric characters
    const numeric = value.replace(/\D/g, '');
    // Add slash after 2 digits
    if (numeric.length >= 2) {
      return numeric.substring(0, 2) + '/' + numeric.substring(2, 4);
    }
    return numeric;
  };

  const getCardType = (cardNumber: string) => {
    const number = cardNumber.replace(/\s/g, '');
    
    if (/^4/.test(number)) return 'visa';
    if (/^5[1-5]/.test(number)) return 'mastercard';
    if (/^3[47]/.test(number)) return 'amex';
    if (/^6/.test(number)) return 'discover';
    
    return 'unknown';
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!cardData.holderName.trim()) {
      newErrors.holderName = t('validation.required');
    }
    
    if (!cardData.cardNumber.replace(/\s/g, '')) {
      newErrors.cardNumber = t('validation.required');
    } else if (cardData.cardNumber.replace(/\s/g, '').length < 13) {
      newErrors.cardNumber = t('validation.invalidCardNumber');
    }
    
    if (!cardData.expiryDate) {
      newErrors.expiryDate = t('validation.required');
    } else if (!/^\d{2}\/\d{2}$/.test(cardData.expiryDate)) {
      newErrors.expiryDate = t('validation.invalidExpiryDate');
    } else {
      // Check if expiry date is in the future
      const [month, year] = cardData.expiryDate.split('/');
      const expiry = new Date(2000 + parseInt(year), parseInt(month) - 1);
      const now = new Date();
      if (expiry < now) {
        newErrors.expiryDate = t('validation.cardExpired');
      }
    }
    
    if (!cardData.cvc) {
      newErrors.cvc = t('validation.required');
    } else if (cardData.cvc.length < 3) {
      newErrors.cvc = t('validation.invalidCVC');
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof CardData, value: string) => {
    let formattedValue = value;
    
    if (field === 'cardNumber') {
      formattedValue = formatCardNumber(value);
    } else if (field === 'expiryDate') {
      formattedValue = formatExpiryDate(value);
    } else if (field === 'cvc') {
      formattedValue = value.replace(/\D/g, '').substring(0, 4);
    }
    
    setCardData(prev => ({ ...prev, [field]: formattedValue }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    try {
      // Mock Stripe payment processing
      // In real implementation, this would integrate with Stripe API
      console.log('Processing payment with Stripe...', { cardData, amount, currency });
      
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Mock successful payment
      onPaymentSuccess();
      
    } catch (error) {
      console.error('Payment failed:', error);
      setErrors({ general: t('payment.paymentFailed') });
    } finally {
      setLoading(false);
    }
  };

  const cardType = getCardType(cardData.cardNumber);

  return (
    <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">
          {t('payment.cardDetails')}
        </h3>
        <div className="flex items-center gap-2">
          <Icon name="shield-check" className="w-5 h-5 text-green-500" />
          <span className="text-sm text-gray-600">{t('payment.securePayment')}</span>
        </div>
      </div>

      {/* Payment Summary */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6">
        <div className="flex items-center justify-between">
          <span className="text-gray-600">{t('payment.total')}</span>
          <span className="text-2xl font-bold text-gray-900">
            {formatPrice(amount)}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {errors.general && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-800">{errors.general}</p>
          </div>
        )}

        <Input
          label={t('payment.cardHolderName')}
          value={cardData.holderName}
          onChange={(value) => handleInputChange('holderName', value)}
          error={errors.holderName}
          placeholder={t('payment.cardHolderNamePlaceholder')}
          required
        />

        <div className="relative">
          <Input
            label={t('payment.cardNumber')}
            value={cardData.cardNumber}
            onChange={(value) => handleInputChange('cardNumber', value)}
            error={errors.cardNumber}
            placeholder="1234 5678 9012 3456"
            required
            dir="ltr"
          />
          {cardType !== 'unknown' && (
            <div className="absolute left-3 top-9 flex items-center">
              <Icon 
                name={cardType === 'visa' ? 'credit-card' : 'credit-card'} 
                className="w-5 h-5 text-gray-400" 
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label={t('payment.expiryDate')}
            value={cardData.expiryDate}
            onChange={(value) => handleInputChange('expiryDate', value)}
            error={errors.expiryDate}
            placeholder="MM/YY"
            required
            dir="ltr"
          />
          <Input
            label={t('payment.cvc')}
            value={cardData.cvc}
            onChange={(value) => handleInputChange('cvc', value)}
            error={errors.cvc}
            placeholder="123"
            required
            dir="ltr"
          />
        </div>

        {/* Payment Security Features */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Icon name="info" className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">{t('payment.securityNotice')}</p>
              <ul className="space-y-1 text-xs">
                <li>• {t('payment.encryptedTransmission')}</li>
                <li>• {t('payment.pciCompliant')}</li>
                <li>• {t('payment.noCardStorage')}</li>
              </ul>
            </div>
          </div>
        </div>

        <Button
          type="submit"
          disabled={loading}
          isLoading={loading}
          className="w-full"
          size="lg"
        >
          {loading 
            ? t('payment.processing') 
            : `${t('payment.pay')} ${formatPrice(amount)}`
          }
        </Button>

        {/* Supported Cards */}
        <div className="flex items-center justify-center gap-4 pt-4 border-t border-gray-200">
          <span className="text-xs text-gray-500">{t('payment.acceptedCards')}</span>
          <div className="flex items-center gap-2">
            <Icon name="credit-card" className="w-6 h-6 text-gray-400" />
            <span className="text-xs text-gray-500">Visa, Mastercard, Mada</span>
          </div>
        </div>
      </form>
    </div>
  );
}