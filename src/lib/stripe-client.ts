'use client';

import { loadStripe, Stripe } from '@stripe/stripe-js';

let stripePromise: Promise<Stripe | null>;

export const getStripe = () => {
  if (!stripePromise) {
    const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    
    if (!publishableKey) {
      throw new Error('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set');
    }

    stripePromise = loadStripe(publishableKey);
  }
  
  return stripePromise;
};

// Payment processing helper
export const processPayment = async ({
  clientSecret,
  paymentMethodId,
  confirmationTokenId,
}: {
  clientSecret: string;
  paymentMethodId?: string;
  confirmationTokenId?: string;
}) => {
  const stripe = await getStripe();
  
  if (!stripe) {
    throw new Error('Stripe failed to load');
  }

  try {
    let result;
    
    if (paymentMethodId) {
      // Confirm payment with payment method
      result = await stripe.confirmPayment({
        clientSecret,
        confirmParams: {
          payment_method: paymentMethodId,
        },
        redirect: 'if_required',
      });
    } else if (confirmationTokenId) {
      // Confirm payment with confirmation token
      result = await stripe.confirmPayment({
        clientSecret,
        confirmParams: {
          confirmation_token: confirmationTokenId,
        },
        redirect: 'if_required',
      });
    } else {
      throw new Error('Either paymentMethodId or confirmationTokenId is required');
    }

    return result;
  } catch (error) {
    console.error('Payment processing error:', error);
    throw error;
  }
};

// Create payment method
export const createPaymentMethod = async ({
  type = 'card',
  card,
  billing_details,
}: {
  type?: 'card';
  card?: any;
  billing_details?: {
    name?: string;
    email?: string;
    address?: {
      country?: string;
      postal_code?: string;
    };
  };
}) => {
  const stripe = await getStripe();
  
  if (!stripe) {
    throw new Error('Stripe failed to load');
  }

  try {
    const result = await stripe.createPaymentMethod({
      type,
      card,
      billing_details,
    });

    return result;
  } catch (error) {
    console.error('Payment method creation error:', error);
    throw error;
  }
};

// Payment status checking
export const retrievePaymentIntent = async (clientSecret: string) => {
  const stripe = await getStripe();
  
  if (!stripe) {
    throw new Error('Stripe failed to load');
  }

  try {
    const result = await stripe.retrievePaymentIntent(clientSecret);
    return result;
  } catch (error) {
    console.error('Payment intent retrieval error:', error);
    throw error;
  }
};