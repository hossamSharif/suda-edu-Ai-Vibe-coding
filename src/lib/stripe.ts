import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not set in environment variables');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20',
  typescript: true,
});

// Stripe client-side configuration
export const getStripePublishableKey = () => {
  const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  if (!key) {
    throw new Error('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set');
  }
  return key;
};

// Payment intent creation for course subscriptions
export const createPaymentIntent = async ({
  amount,
  currency = 'SAR',
  courseId,
  userId,
  metadata = {},
}: {
  amount: number;
  currency?: string;
  courseId: string;
  userId: string;
  metadata?: Record<string, string>;
}) => {
  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: currency.toLowerCase(),
      metadata: {
        courseId,
        userId,
        type: 'course_subscription',
        ...metadata,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return paymentIntent;
  } catch (error) {
    console.error('Error creating payment intent:', error);
    throw new Error('Failed to create payment intent');
  }
};

// Customer creation for registered users
export const createStripeCustomer = async ({
  email,
  name,
  userId,
}: {
  email: string;
  name: string;
  userId: string;
}) => {
  try {
    const customer = await stripe.customers.create({
      email,
      name,
      metadata: {
        userId,
      },
    });

    return customer;
  } catch (error) {
    console.error('Error creating Stripe customer:', error);
    throw new Error('Failed to create Stripe customer');
  }
};

// Retrieve payment intent status
export const retrievePaymentIntent = async (paymentIntentId: string) => {
  try {
    return await stripe.paymentIntents.retrieve(paymentIntentId);
  } catch (error) {
    console.error('Error retrieving payment intent:', error);
    throw new Error('Failed to retrieve payment intent');
  }
};

// Subscription management (for future recurring payments)
export const createSubscription = async ({
  customerId,
  priceId,
  metadata = {},
}: {
  customerId: string;
  priceId: string;
  metadata?: Record<string, string>;
}) => {
  try {
    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      metadata,
      expand: ['latest_invoice.payment_intent'],
    });

    return subscription;
  } catch (error) {
    console.error('Error creating subscription:', error);
    throw new Error('Failed to create subscription');
  }
};

// Price creation for courses
export const createCoursePrice = async ({
  courseId,
  amount,
  currency = 'SAR',
  courseName,
}: {
  courseId: string;
  amount: number;
  currency?: string;
  courseName: string;
}) => {
  try {
    // Create product first
    const product = await stripe.products.create({
      name: courseName,
      metadata: {
        courseId,
        type: 'course',
      },
    });

    // Create price for the product
    const price = await stripe.prices.create({
      unit_amount: Math.round(amount * 100), // Convert to cents
      currency: currency.toLowerCase(),
      product: product.id,
      metadata: {
        courseId,
      },
    });

    return { product, price };
  } catch (error) {
    console.error('Error creating course price:', error);
    throw new Error('Failed to create course price');
  }
};

// Webhook signature verification
export const constructWebhookEvent = (
  payload: string | Buffer,
  signature: string,
  secret: string
) => {
  try {
    return stripe.webhooks.constructEvent(payload, signature, secret);
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    throw new Error('Invalid webhook signature');
  }
};

// Payment status helpers
export const isPaymentSuccessful = (paymentIntent: Stripe.PaymentIntent): boolean => {
  return paymentIntent.status === 'succeeded';
};

export const isPaymentFailed = (paymentIntent: Stripe.PaymentIntent): boolean => {
  return ['canceled', 'payment_failed'].includes(paymentIntent.status);
};

export const isPaymentPending = (paymentIntent: Stripe.PaymentIntent): boolean => {
  return ['processing', 'requires_action', 'requires_confirmation'].includes(paymentIntent.status);
};