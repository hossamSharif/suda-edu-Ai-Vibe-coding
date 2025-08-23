'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { loadStripe, StripeElementsOptions } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { api } from '@/lib/api';
import { toast } from 'react-hot-toast';
import { Loader2, CreditCard, AlertCircle, CheckCircle } from 'lucide-react';

// Stripe promise
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

interface StripePaymentFormProps {
  courseId: string;
  amount: number;
  currency: string;
  courseName: string;
  onSuccess: (subscriptionId: string) => void;
  onCancel: () => void;
}

interface PaymentFormProps extends StripePaymentFormProps {
  clientSecret: string;
  subscriptionId: string;
}

const PaymentForm: React.FC<PaymentFormProps> = ({
  clientSecret,
  subscriptionId,
  amount,
  currency,
  courseName,
  onSuccess,
  onCancel,
}) => {
  const t = useTranslations('subscription');
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'succeeded' | 'failed'>('idle');

  const confirmPaymentMutation = api.subscription.confirmStripePayment.useMutation({
    onSuccess: () => {
      setPaymentStatus('succeeded');
      toast.success(t('paymentSuccess'));
      onSuccess(subscriptionId);
    },
    onError: (error) => {
      setPaymentStatus('failed');
      setPaymentError(error.message);
      toast.error(error.message);
    },
  });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setPaymentError(null);
    setPaymentStatus('processing');

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      setPaymentError(t('cardElementNotFound'));
      setIsProcessing(false);
      return;
    }

    try {
      // Confirm the payment with the client secret
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: 'Customer', // You can get this from user profile
          },
        },
      });

      if (error) {
        setPaymentError(error.message || t('paymentFailed'));
        setPaymentStatus('failed');
      } else if (paymentIntent?.status === 'succeeded') {
        // Confirm payment on the backend
        await confirmPaymentMutation.mutateAsync({
          paymentIntentId: paymentIntent.id,
          subscriptionId,
        });
      }
    } catch (error: any) {
      setPaymentError(error.message || t('paymentFailed'));
      setPaymentStatus('failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#424770',
        '::placeholder': {
          color: '#aab7c4',
        },
      },
      invalid: {
        color: '#9e2146',
      },
    },
    hidePostalCode: true,
  };

  return (
    <Card className="p-6 space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900">
          {t('securePayment')}
        </h3>
        <p className="text-sm text-gray-600 mt-1">
          {t('paymentSecuredBy')} Stripe
        </p>
      </div>

      {/* Payment Details */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <div className="flex justify-between items-center">
          <span className="font-medium">{courseName}</span>
          <span className="font-bold text-lg">
            {(amount / 100).toLocaleString()} {currency.toUpperCase()}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Card Element */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            <CreditCard className="inline w-4 h-4 mr-2" />
            {t('cardInformation')}
          </label>
          <div className="border border-gray-300 rounded-md p-3 bg-white">
            <CardElement options={cardElementOptions} />
          </div>
        </div>

        {/* Error Message */}
        {paymentError && (
          <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-md">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm">{paymentError}</span>
          </div>
        )}

        {/* Success Message */}
        {paymentStatus === 'succeeded' && (
          <div className="flex items-center space-x-2 text-green-600 bg-green-50 p-3 rounded-md">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm">{t('paymentSuccessful')}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isProcessing || paymentStatus === 'succeeded'}
            className="order-2 sm:order-1"
          >
            {t('cancel')}
          </Button>
          <Button
            type="submit"
            disabled={!stripe || isProcessing || paymentStatus === 'succeeded'}
            className="order-1 sm:order-2 flex-1"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {t('processingPayment')}
              </>
            ) : paymentStatus === 'succeeded' ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                {t('paymentCompleted')}
              </>
            ) : (
              `${t('payNow')} ${(amount / 100).toLocaleString()} ${currency.toUpperCase()}`
            )}
          </Button>
        </div>
      </form>

      {/* Security Notice */}
      <div className="text-xs text-gray-500 text-center border-t pt-4">
        <p>{t('securityNotice')}</p>
      </div>
    </Card>
  );
};

const StripePaymentForm: React.FC<StripePaymentFormProps> = (props) => {
  const t = useTranslations('subscription');
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [subscriptionId, setSubscriptionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createSubscriptionMutation = api.subscription.createSubscription.useMutation({
    onSuccess: (data) => {
      if (data.stripePaymentIntent?.client_secret) {
        setClientSecret(data.stripePaymentIntent.client_secret);
        setSubscriptionId(data.subscription.id);
      } else {
        setError(t('paymentIntentNotCreated'));
      }
      setIsLoading(false);
    },
    onError: (error) => {
      setError(error.message);
      setIsLoading(false);
      toast.error(error.message);
    },
  });

  useEffect(() => {
    // Create subscription and payment intent when component mounts
    setIsLoading(true);
    createSubscriptionMutation.mutate({
      courseId: props.courseId,
      paymentMethod: 'STRIPE',
    });
  }, [props.courseId]);

  const elementsOptions: StripeElementsOptions = {
    clientSecret: clientSecret || undefined,
    appearance: {
      theme: 'stripe',
      variables: {
        colorPrimary: '#3b82f6',
      },
    },
  };

  if (isLoading) {
    return (
      <Card className="p-8 text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
        <p className="text-gray-600">{t('preparingPayment')}</p>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {t('paymentError')}
          </h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={props.onCancel} variant="outline">
            {t('goBack')}
          </Button>
        </div>
      </Card>
    );
  }

  if (!clientSecret || !subscriptionId) {
    return (
      <Card className="p-6">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {t('setupIncomplete')}
          </h3>
          <p className="text-gray-600 mb-4">{t('paymentSetupFailed')}</p>
          <Button onClick={props.onCancel} variant="outline">
            {t('goBack')}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Elements stripe={stripePromise} options={elementsOptions}>
      <PaymentForm
        {...props}
        clientSecret={clientSecret}
        subscriptionId={subscriptionId}
      />
    </Elements>
  );
};

export default StripePaymentForm;