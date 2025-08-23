import { NextRequest, NextResponse } from 'next/server';
import { constructWebhookEvent } from '@/lib/stripe';
import { createClient } from '@supabase/supabase-js';
import { sendPaymentSuccessEmail, sendPaymentFailureEmail } from '@/lib/email-notifications';
import { 
  checkWebhookRateLimit, 
  logWebhookEvent, 
  isValidWebhookSource, 
  isEventAlreadyProcessed,
  WEBHOOK_SECURITY_HEADERS 
} from '@/lib/webhook-security';
import Stripe from 'stripe';

// Initialize Supabase client with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    // Security checks
    if (!checkWebhookRateLimit(req)) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429, headers: WEBHOOK_SECURITY_HEADERS }
      );
    }

    if (!isValidWebhookSource(req)) {
      return NextResponse.json(
        { error: 'Invalid webhook source' },
        { status: 400, headers: WEBHOOK_SECURITY_HEADERS }
      );
    }

    const body = await req.text();
    const signature = req.headers.get('stripe-signature');

    if (!signature) {
      console.error('No Stripe signature found');
      logWebhookEvent('signature_missing', false, { ip: req.ip });
      return NextResponse.json(
        { error: 'No signature provided' },
        { status: 400, headers: WEBHOOK_SECURITY_HEADERS }
      );
    }

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error('Stripe webhook secret not configured');
      return NextResponse.json(
        { error: 'Webhook secret not configured' },
        { status: 500 }
      );
    }

    // Verify webhook signature
    let event: Stripe.Event;
    try {
      event = constructWebhookEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      );
    }

    console.log('Stripe webhook event received:', event.type);

    // Check for duplicate events
    if (isEventAlreadyProcessed(event.id)) {
      console.log('Event already processed:', event.id);
      logWebhookEvent(event.type, true, { duplicate: true, eventId: event.id });
      return NextResponse.json({ received: true }, { headers: WEBHOOK_SECURITY_HEADERS });
    }

    // Handle different event types
    let processingSuccess = false;
    try {
      switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;

      case 'payment_intent.payment_failed':
        await handlePaymentIntentFailed(event.data.object as Stripe.PaymentIntent);
        break;

      case 'payment_intent.canceled':
        await handlePaymentIntentCanceled(event.data.object as Stripe.PaymentIntent);
        break;

      case 'payment_intent.requires_action':
        await handlePaymentIntentRequiresAction(event.data.object as Stripe.PaymentIntent);
        break;

      case 'charge.dispute.created':
        await handleChargeDispute(event.data.object as Stripe.Dispute);
        break;

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }
      
      processingSuccess = true;
      logWebhookEvent(event.type, true, { eventId: event.id });

    } catch (processingError) {
      console.error('Event processing error:', processingError);
      logWebhookEvent(event.type, false, { 
        eventId: event.id, 
        error: processingError.message 
      });
      throw processingError;
    }

    return NextResponse.json(
      { received: true },
      { headers: WEBHOOK_SECURITY_HEADERS }
    );

  } catch (error) {
    console.error('Webhook processing error:', error);
    logWebhookEvent('webhook_error', false, { 
      error: error.message,
      ip: req.ip 
    });
    
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500, headers: WEBHOOK_SECURITY_HEADERS }
    );
  }
}

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  console.log('Payment succeeded:', paymentIntent.id);

  try {
    // Find subscription by payment intent ID
    const { data: subscription, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('stripe_payment_intent_id', paymentIntent.id)
      .single();

    if (subscriptionError || !subscription) {
      console.error('Subscription not found for payment intent:', paymentIntent.id);
      throw new Error('Subscription not found');
    }

    // Update subscription status to ACTIVE
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({
        status: 'ACTIVE',
        payment_status: 'COMPLETED',
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', subscription.id);

    if (updateError) {
      console.error('Error updating subscription status:', updateError);
      throw updateError;
    }

    // Update enrollment count for the course
    await supabase.rpc('increment_enrollment_count', {
      course_id: subscription.course_id
    });

    console.log(`Subscription ${subscription.id} activated for payment intent ${paymentIntent.id}`);

    // Get subscription with user and course details for email
    const { data: subscriptionWithDetails, error: detailsError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        user_profiles:user_id (name, email),
        courses:course_id (title, title_translations)
      `)
      .eq('id', subscription.id)
      .single();

    if (!detailsError && subscriptionWithDetails) {
      // Send success email notification to user
      try {
        await sendPaymentSuccessEmail(subscriptionWithDetails);
      } catch (emailError) {
        console.error('Failed to send payment success email:', emailError);
        // Don't throw error for email failure - payment is still successful
      }
    }

  } catch (error) {
    console.error('Error handling payment success:', error);
    throw error;
  }
}

async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  console.log('Payment failed:', paymentIntent.id);

  try {
    // Find subscription by payment intent ID
    const { data: subscription, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('stripe_payment_intent_id', paymentIntent.id)
      .single();

    if (subscriptionError || !subscription) {
      console.error('Subscription not found for payment intent:', paymentIntent.id);
      return; // Don't throw error for not found subscription in failure case
    }

    // Update subscription status to FAILED
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({
        status: 'REJECTED',
        payment_status: 'FAILED',
        admin_notes: `Payment failed: ${paymentIntent.last_payment_error?.message || 'Unknown error'}`,
        updated_at: new Date().toISOString(),
      })
      .eq('id', subscription.id);

    if (updateError) {
      console.error('Error updating subscription status for failed payment:', updateError);
      throw updateError;
    }

    console.log(`Subscription ${subscription.id} marked as failed for payment intent ${paymentIntent.id}`);

    // Get subscription with user and course details for email
    const { data: subscriptionWithDetails, error: detailsError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        user_profiles:user_id (name, email),
        courses:course_id (title, title_translations)
      `)
      .eq('id', subscription.id)
      .single();

    if (!detailsError && subscriptionWithDetails) {
      // Send payment failure email notification to user
      try {
        await sendPaymentFailureEmail(
          subscriptionWithDetails, 
          paymentIntent.last_payment_error?.message
        );
      } catch (emailError) {
        console.error('Failed to send payment failure email:', emailError);
        // Don't throw error for email failure
      }
    }

  } catch (error) {
    console.error('Error handling payment failure:', error);
    throw error;
  }
}

async function handlePaymentIntentCanceled(paymentIntent: Stripe.PaymentIntent) {
  console.log('Payment canceled:', paymentIntent.id);

  try {
    // Find subscription by payment intent ID
    const { data: subscription, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('stripe_payment_intent_id', paymentIntent.id)
      .single();

    if (subscriptionError || !subscription) {
      console.error('Subscription not found for payment intent:', paymentIntent.id);
      return; // Don't throw error for not found subscription
    }

    // Update subscription status to CANCELED
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({
        status: 'REJECTED',
        payment_status: 'FAILED',
        admin_notes: 'Payment was canceled by user or system',
        updated_at: new Date().toISOString(),
      })
      .eq('id', subscription.id);

    if (updateError) {
      console.error('Error updating subscription status for canceled payment:', updateError);
      throw updateError;
    }

    console.log(`Subscription ${subscription.id} marked as canceled for payment intent ${paymentIntent.id}`);

  } catch (error) {
    console.error('Error handling payment cancellation:', error);
    throw error;
  }
}

async function handlePaymentIntentRequiresAction(paymentIntent: Stripe.PaymentIntent) {
  console.log('Payment requires action:', paymentIntent.id);

  try {
    // Find subscription by payment intent ID
    const { data: subscription, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('stripe_payment_intent_id', paymentIntent.id)
      .single();

    if (subscriptionError || !subscription) {
      console.error('Subscription not found for payment intent:', paymentIntent.id);
      return;
    }

    // Update subscription with action required status
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({
        status: 'PENDING',
        payment_status: 'PENDING',
        admin_notes: 'Payment requires additional authentication or action',
        updated_at: new Date().toISOString(),
      })
      .eq('id', subscription.id);

    if (updateError) {
      console.error('Error updating subscription status for action required:', updateError);
      throw updateError;
    }

    console.log(`Subscription ${subscription.id} marked as requiring action for payment intent ${paymentIntent.id}`);

  } catch (error) {
    console.error('Error handling payment action required:', error);
    throw error;
  }
}

async function handleChargeDispute(dispute: Stripe.Dispute) {
  console.log('Charge dispute created:', dispute.id);

  try {
    // Log dispute for admin review
    // In a real application, you might want to create a disputes table
    console.log(`Dispute created: ${dispute.id}, Reason: ${dispute.reason}, Amount: ${dispute.amount}`);

    // TODO: Create dispute record and notify admin
    // TODO: Potentially suspend related subscription pending resolution

  } catch (error) {
    console.error('Error handling charge dispute:', error);
    throw error;
  }
}