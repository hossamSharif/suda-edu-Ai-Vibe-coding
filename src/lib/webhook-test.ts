/**
 * Webhook testing utilities for development
 * This file helps test webhook functionality locally
 */

export interface MockStripeEvent {
  id: string;
  type: string;
  data: {
    object: any;
  };
  created: number;
}

export function createMockPaymentIntentSucceeded(paymentIntentId: string): MockStripeEvent {
  return {
    id: `evt_test_${Date.now()}`,
    type: 'payment_intent.succeeded',
    data: {
      object: {
        id: paymentIntentId,
        status: 'succeeded',
        amount: 5000, // 50.00 SAR in cents
        currency: 'sar',
        metadata: {
          courseId: 'course-test-123',
          userId: 'user-test-123',
          subscriptionId: 'sub-test-123',
        },
        created: Math.floor(Date.now() / 1000),
      },
    },
    created: Math.floor(Date.now() / 1000),
  };
}

export function createMockPaymentIntentFailed(paymentIntentId: string, errorMessage?: string): MockStripeEvent {
  return {
    id: `evt_test_${Date.now()}`,
    type: 'payment_intent.payment_failed',
    data: {
      object: {
        id: paymentIntentId,
        status: 'payment_failed',
        amount: 5000,
        currency: 'sar',
        last_payment_error: {
          message: errorMessage || 'Your card was declined.',
          type: 'card_error',
          code: 'card_declined',
        },
        metadata: {
          courseId: 'course-test-123',
          userId: 'user-test-123',
          subscriptionId: 'sub-test-123',
        },
        created: Math.floor(Date.now() / 1000),
      },
    },
    created: Math.floor(Date.now() / 1000),
  };
}

export function createMockPaymentIntentCanceled(paymentIntentId: string): MockStripeEvent {
  return {
    id: `evt_test_${Date.now()}`,
    type: 'payment_intent.canceled',
    data: {
      object: {
        id: paymentIntentId,
        status: 'canceled',
        amount: 5000,
        currency: 'sar',
        metadata: {
          courseId: 'course-test-123',
          userId: 'user-test-123',
          subscriptionId: 'sub-test-123',
        },
        created: Math.floor(Date.now() / 1000),
      },
    },
    created: Math.floor(Date.now() / 1000),
  };
}

/**
 * Test webhook endpoint with mock data
 * Usage: Call this function from a test or development script
 */
export async function testWebhookEndpoint(baseUrl: string, event: MockStripeEvent) {
  try {
    console.log('Testing webhook with event:', event.type);
    
    const response = await fetch(`${baseUrl}/api/webhooks/stripe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': 'test-signature', // In real testing, use Stripe CLI
      },
      body: JSON.stringify(event),
    });

    const result = await response.json();
    
    console.log('Webhook response status:', response.status);
    console.log('Webhook response body:', result);
    
    return {
      success: response.ok,
      status: response.status,
      data: result,
    };

  } catch (error) {
    console.error('Webhook test failed:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Development script to test all webhook scenarios
 */
export async function runWebhookTests() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  
  console.log('🧪 Starting webhook tests...');
  
  // Test successful payment
  const successEvent = createMockPaymentIntentSucceeded('pi_test_success_123');
  await testWebhookEndpoint(baseUrl, successEvent);
  
  // Test failed payment
  const failureEvent = createMockPaymentIntentFailed('pi_test_failure_123', 'Insufficient funds');
  await testWebhookEndpoint(baseUrl, failureEvent);
  
  // Test canceled payment
  const cancelEvent = createMockPaymentIntentCanceled('pi_test_cancel_123');
  await testWebhookEndpoint(baseUrl, cancelEvent);
  
  console.log('✅ Webhook tests completed');
}

// Instructions for manual testing
export const WEBHOOK_TESTING_INSTRUCTIONS = `
Webhook Testing Instructions:

1. Development Testing (Mock events):
   - Import runWebhookTests() and call it from a test script
   - Use the mock event creators for unit tests

2. Stripe CLI Testing (Real events):
   - Install Stripe CLI: https://stripe.com/docs/stripe-cli
   - Login: stripe login
   - Forward events: stripe listen --forward-to localhost:3000/api/webhooks/stripe
   - Copy webhook signing secret to .env.local
   - Test payments in Stripe Dashboard test mode

3. Production Testing:
   - Configure webhook endpoint in Stripe Dashboard
   - Set webhook URL: https://yourdomain.com/api/webhooks/stripe
   - Enable events: payment_intent.succeeded, payment_intent.payment_failed, payment_intent.canceled
   - Use webhook signing secret from Stripe Dashboard

Events handled:
- payment_intent.succeeded → Activates subscription
- payment_intent.payment_failed → Marks subscription as failed
- payment_intent.canceled → Marks subscription as canceled
- payment_intent.requires_action → Updates status to pending
- charge.dispute.created → Logs dispute for admin review
`;