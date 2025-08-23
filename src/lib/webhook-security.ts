import { NextRequest } from 'next/server';

// Rate limiting for webhook endpoint
const webhookAttempts = new Map<string, { count: number; lastAttempt: number }>();

export function checkWebhookRateLimit(request: NextRequest): boolean {
  const ip = request.ip || request.headers.get('x-forwarded-for') || 'unknown';
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute window
  const maxAttempts = 100; // Max 100 webhook attempts per minute per IP

  const attempts = webhookAttempts.get(ip) || { count: 0, lastAttempt: 0 };

  // Reset count if window has passed
  if (now - attempts.lastAttempt > windowMs) {
    attempts.count = 0;
  }

  attempts.count++;
  attempts.lastAttempt = now;
  webhookAttempts.set(ip, attempts);

  return attempts.count <= maxAttempts;
}

export function logWebhookEvent(eventType: string, success: boolean, metadata?: any) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    eventType,
    success,
    metadata,
  };

  // In production, you might want to send this to a logging service
  if (!success) {
    console.error('Webhook processing failed:', logEntry);
  } else {
    console.log('Webhook processed successfully:', logEntry);
  }

  // Store in database for audit trail if needed
  // await storeWebhookLog(logEntry);
}

export function validateWebhookPayload(body: any): boolean {
  // Basic validation for webhook payload structure
  if (!body || typeof body !== 'object') {
    return false;
  }

  // Check required Stripe event fields
  if (!body.id || !body.type || !body.data) {
    return false;
  }

  return true;
}

export function sanitizeWebhookData(data: any): any {
  // Remove or mask sensitive data before logging
  const sanitized = { ...data };

  // Remove sensitive fields
  if (sanitized.metadata) {
    delete sanitized.metadata.internal_notes;
  }

  // Mask payment method details
  if (sanitized.payment_method) {
    if (sanitized.payment_method.card) {
      sanitized.payment_method.card = {
        ...sanitized.payment_method.card,
        number: '****',
        cvc: '***',
      };
    }
  }

  return sanitized;
}

// Webhook signature verification helper
export function isValidWebhookSource(request: NextRequest): boolean {
  const signature = request.headers.get('stripe-signature');
  const userAgent = request.headers.get('user-agent');

  // Check if request has Stripe signature
  if (!signature) {
    return false;
  }

  // Check if user agent indicates Stripe
  if (userAgent && !userAgent.includes('Stripe')) {
    console.warn('Webhook received from non-Stripe user agent:', userAgent);
  }

  return true;
}

// Idempotency helper to prevent duplicate processing
const processedEvents = new Map<string, number>();

export function isEventAlreadyProcessed(eventId: string): boolean {
  const now = Date.now();
  const retentionMs = 24 * 60 * 60 * 1000; // 24 hours

  // Clean up old events
  for (const [id, timestamp] of processedEvents.entries()) {
    if (now - timestamp > retentionMs) {
      processedEvents.delete(id);
    }
  }

  // Check if event was already processed
  if (processedEvents.has(eventId)) {
    return true;
  }

  // Mark event as processed
  processedEvents.set(eventId, now);
  return false;
}

export const WEBHOOK_SECURITY_HEADERS = {
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
};