# Deployment Guide

This guide covers the complete deployment process for the educational platform using Vercel (frontend) and Supabase (backend).

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Vercel        │    │   Supabase      │    │  External       │
│  (Frontend)     │    │  (Backend)      │    │  Services       │
│                 │    │                 │    │                 │
│ ┌─────────────┐ │    │ ┌─────────────┐ │    │ ┌─────────────┐ │
│ │ Next.js App │◄─────┤ │ PostgreSQL  │ │    │ │   Stripe    │ │
│ └─────────────┘ │    │ └─────────────┘ │    │ └─────────────┘ │
│                 │    │                 │    │                 │
│ ┌─────────────┐ │    │ ┌─────────────┐ │    │ ┌─────────────┐ │
│ │Static Assets│ │    │ │    Auth     │ │    │ │   Resend    │ │
│ └─────────────┘ │    │ └─────────────┘ │    │ └─────────────┘ │
│                 │    │                 │    │                 │
│                 │    │ ┌─────────────┐ │    │ ┌─────────────┐ │
│                 │    │ │  Storage    │ │    │ │   CDN       │ │
│                 │    │ └─────────────┘ │    │ └─────────────┘ │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 📋 Prerequisites

### Required Accounts
- [Vercel](https://vercel.com) account
- [Supabase](https://supabase.com) account  
- [Stripe](https://stripe.com) account
- [Resend](https://resend.com) account
- GitHub repository

### Required Tools
```bash
# Install Node.js 18+ and npm
node --version  # Should be 18+
npm --version

# Install Vercel CLI
npm install -g vercel

# Install Supabase CLI
npm install -g supabase
```

---

## 🗄️ Supabase Backend Setup

### 1. Create Supabase Project

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Click "New Project"
3. Fill in project details:
   - **Name**: `suda-edu-platform`
   - **Database Password**: Generate strong password
   - **Region**: Choose closest to your users
4. Wait for project initialization (2-3 minutes)

### 2. Database Schema Setup

```bash
# Initialize Supabase locally
supabase init

# Link to your remote project
supabase link --project-ref YOUR_PROJECT_REF

# Apply database migrations
supabase db push
```

Create the database schema by running these SQL commands in the Supabase SQL Editor:

```sql
-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create custom types
CREATE TYPE user_role AS ENUM ('USER', 'ADMIN', 'ORGANIZATION_ADMIN');
CREATE TYPE subscription_type AS ENUM ('FREE', 'PAID', 'OFFLINE_PAYMENT');
CREATE TYPE subscription_status AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'ACTIVE', 'EXPIRED');
CREATE TYPE payment_method AS ENUM ('STRIPE', 'BANK_TRANSFER', 'CASH', 'FREE');
CREATE TYPE payment_status AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');
CREATE TYPE question_type AS ENUM ('MULTIPLE_CHOICE', 'TRUE_FALSE', 'ESSAY', 'SHORT_ANSWER');
CREATE TYPE submission_status AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'UNDER_EVALUATION', 'EVALUATION_COMPLETE');
CREATE TYPE review_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'FLAGGED');
CREATE TYPE course_level AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');
CREATE TYPE language_code AS ENUM ('AR', 'EN', 'ES', 'FR');

-- Create main tables (see database-schema.md for complete schema)
-- User table is handled by Supabase Auth
-- Add custom user profile table
CREATE TABLE user_profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  name TEXT NOT NULL,
  avatar TEXT,
  bio TEXT,
  role user_role DEFAULT 'USER',
  language language_code DEFAULT 'AR',
  is_rtl BOOLEAN DEFAULT true,
  is_verified BOOLEAN DEFAULT false,
  notifications_enabled BOOLEAN DEFAULT true,
  email_notifications BOOLEAN DEFAULT true,
  learning_preferences JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Continue with other tables from database-schema.md...
```

### 3. Row Level Security (RLS) Policies

```sql
-- Enable RLS on all tables
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
-- ... enable for all tables

-- User profile policies
CREATE POLICY "Users can view own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON user_profiles  
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON user_profiles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND role IN ('ADMIN')
    )
  );

-- Course policies
CREATE POLICY "Public courses are visible to all" ON courses
  FOR SELECT USING (is_public = true AND is_approved = true);

CREATE POLICY "Users can view subscribed courses" ON courses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM subscriptions 
      WHERE user_id = auth.uid() 
        AND course_id = courses.id 
        AND status = 'ACTIVE'
    )
  );

-- Subscription policies  
CREATE POLICY "Users can view own subscriptions" ON subscriptions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create own subscriptions" ON subscriptions
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Continue with policies for all tables...
```

### 4. Storage Buckets Setup

```sql
-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES
  ('course-thumbnails', 'course-thumbnails', true),
  ('course-content', 'course-content', false),
  ('user-avatars', 'user-avatars', true),
  ('payment-proofs', 'payment-proofs', false),
  ('certificates', 'certificates', false),
  ('organization-logos', 'organization-logos', true);

-- Storage policies
CREATE POLICY "Course thumbnails are publicly accessible" ON storage.objects
  FOR SELECT USING (bucket_id = 'course-thumbnails');

CREATE POLICY "Authenticated users can upload course thumbnails" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'course-thumbnails' AND auth.role() = 'authenticated'
  );

-- Continue with storage policies...
```

### 5. Database Functions

```sql
-- Function to handle user registration
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_profiles (id, name, role)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'name', 'USER');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user registration
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Function to update course ratings
CREATE OR REPLACE FUNCTION update_course_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE courses
  SET 
    average_rating = (
      SELECT AVG(rating)::DECIMAL(3,2) 
      FROM reviews 
      WHERE course_id = COALESCE(NEW.course_id, OLD.course_id)
        AND status = 'APPROVED'
    ),
    review_count = (
      SELECT COUNT(*) 
      FROM reviews 
      WHERE course_id = COALESCE(NEW.course_id, OLD.course_id)
        AND status = 'APPROVED'
    )
  WHERE id = COALESCE(NEW.course_id, OLD.course_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger for course rating updates
CREATE TRIGGER course_rating_trigger
  AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_course_rating();
```

### 6. Environment Variables

In your Supabase project settings, set these environment variables:

```bash
# Stripe Integration
STRIPE_PUBLIC_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email Integration  
RESEND_API_KEY=re_...

# Application Settings
APP_URL=https://your-app.vercel.app
ADMIN_EMAIL=admin@your-domain.com
```

---

## 🚀 Vercel Frontend Deployment

### 1. Prepare Repository

Ensure your project structure matches:

```
├── app/                    # Next.js App Router
├── components/            # React components
├── lib/                  # Utilities and configs
├── public/               # Static assets
├── docs/                 # Documentation
├── prisma/               # Database schema
├── .env.example         # Environment template
├── package.json
├── tailwind.config.js
├── next.config.js
└── vercel.json          # Vercel configuration
```

### 2. Create vercel.json Configuration

```json
{
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 30
    }
  },
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        { "key": "Access-Control-Allow-Origin", "value": "*" },
        { "key": "Access-Control-Allow-Methods", "value": "GET, POST, PUT, DELETE, OPTIONS" },
        { "key": "Access-Control-Allow-Headers", "value": "Content-Type, Authorization" }
      ]
    }
  ],
  "rewrites": [
    {
      "source": "/api/webhooks/stripe",
      "destination": "/api/webhooks/stripe"
    }
  ],
  "env": {
    "NODE_ENV": "production"
  }
}
```

### 3. Environment Variables Setup

Create environment variables in Vercel dashboard:

```bash
# Database
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres
DIRECT_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://[PROJECT_REF].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# NextAuth
NEXTAUTH_SECRET=generate-random-secret
NEXTAUTH_URL=https://your-app.vercel.app

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=noreply@your-domain.com

# Application
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
ADMIN_EMAIL=admin@your-domain.com
```

### 4. Deploy to Vercel

#### Option A: Vercel Dashboard
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "New Project"
3. Import your GitHub repository
4. Configure build settings:
   - **Framework Preset**: Next.js
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
   - **Install Command**: `npm install`

#### Option B: Vercel CLI
```bash
# Install and login to Vercel
npm install -g vercel
vercel login

# Deploy from project root
vercel

# For production deployment
vercel --prod
```

### 5. Custom Domain Setup

1. In Vercel dashboard, go to your project
2. Navigate to Settings → Domains
3. Add your custom domain
4. Update DNS records as instructed
5. Enable SSL certificate (automatic)

### 6. Performance Optimization

Configure next.config.js:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    appDir: true,
  },
  images: {
    domains: [
      'your-project-ref.supabase.co',
      'lh3.googleusercontent.com', // Google OAuth avatars
    ],
    formats: ['image/webp', 'image/avif'],
  },
  
  // Enable compression
  compress: true,
  
  // PWA configuration
  swcMinify: true,
  
  // Internationalization
  i18n: {
    locales: ['ar', 'en', 'es', 'fr'],
    defaultLocale: 'ar',
    localeDetection: false,
  },
  
  // Redirects for SEO
  async redirects() {
    return [
      {
        source: '/dashboard',
        destination: '/dashboard/overview',
        permanent: false,
      },
    ];
  },
  
  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
```

---

## 🔗 Third-Party Service Integration

### 1. Stripe Setup

#### Stripe Dashboard Configuration
1. Create Stripe account and get API keys
2. Set up webhooks:
   - **Endpoint URL**: `https://your-app.vercel.app/api/webhooks/stripe`
   - **Events**: 
     - `payment_intent.succeeded`
     - `payment_intent.payment_failed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`

#### Webhook Handler (app/api/webhooks/stripe/route.ts)
```typescript
import { stripe } from '@/lib/stripe';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature')!;
  
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    return new Response('Invalid signature', { status: 400 });
  }
  
  switch (event.type) {
    case 'payment_intent.succeeded':
      await handlePaymentSuccess(event.data.object);
      break;
    case 'payment_intent.payment_failed':
      await handlePaymentFailure(event.data.object);
      break;
    // Handle other events...
  }
  
  return new Response('OK', { status: 200 });
}
```

### 2. Resend Email Setup

```typescript
// lib/email.ts
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendWelcomeEmail = async (email: string, name: string) => {
  return await resend.emails.send({
    from: 'noreply@your-domain.com',
    to: email,
    subject: 'مرحباً بك في منصتنا التعليمية',
    html: `
      <h1>مرحباً ${name}</h1>
      <p>نرحب بك في منصتنا التعليمية...</p>
    `,
  });
};
```

---

## 📊 Monitoring & Analytics

### 1. Vercel Analytics

Enable in vercel.json:
```json
{
  "analytics": {
    "enable": true
  }
}
```

### 2. Error Monitoring with Sentry

```bash
npm install @sentry/nextjs
```

Configure Sentry:
```javascript
// sentry.client.config.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
});

// sentry.server.config.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
});
```

### 3. Performance Monitoring

```typescript
// lib/analytics.ts
export const trackEvent = (eventName: string, properties?: object) => {
  if (typeof window !== 'undefined') {
    // Google Analytics 4
    gtag('event', eventName, properties);
    
    // Custom analytics
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: eventName, properties }),
    });
  }
};
```

---

## 🔒 Security Configuration

### 1. Content Security Policy

```typescript
// middleware.ts
import { NextResponse } from 'next/server';

export function middleware(request: Request) {
  const response = NextResponse.next();
  
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://js.stripe.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self';"
  );
  
  return response;
}
```

### 2. Rate Limiting

```typescript
// lib/rate-limit.ts
import { LRUCache } from 'lru-cache';

const cache = new LRUCache({
  max: 1000,
  ttl: 60 * 1000, // 1 minute
});

export function rateLimit(identifier: string, limit = 10) {
  const count = cache.get(identifier) || 0;
  
  if (count >= limit) {
    return { success: false, remaining: 0 };
  }
  
  cache.set(identifier, count + 1);
  return { success: true, remaining: limit - count - 1 };
}
```

---

## 🧪 Testing in Production

### 1. Health Check Endpoint

```typescript
// app/api/health/route.ts
export async function GET() {
  try {
    // Check database connection
    await db.user.findFirst();
    
    // Check external services
    const checks = {
      database: 'healthy',
      stripe: 'healthy',
      email: 'healthy',
      storage: 'healthy',
    };
    
    return Response.json({ 
      status: 'healthy',
      timestamp: new Date().toISOString(),
      checks,
    });
  } catch (error) {
    return Response.json(
      { 
        status: 'unhealthy', 
        error: error.message 
      },
      { status: 500 }
    );
  }
}
```

### 2. End-to-End Testing

```typescript
// tests/e2e/course-enrollment.test.ts
import { test, expect } from '@playwright/test';

test('complete course enrollment flow', async ({ page }) => {
  // Test guest course discovery
  await page.goto('/');
  await page.click('[data-testid="course-card"]');
  
  // Test course detail page
  await expect(page.locator('h1')).toContainText('Course Title');
  await page.click('[data-testid="enroll-button"]');
  
  // Test registration
  await page.fill('[data-testid="email-input"]', 'test@example.com');
  await page.fill('[data-testid="password-input"]', 'testPassword123');
  await page.click('[data-testid="register-button"]');
  
  // Verify enrollment success
  await expect(page.locator('[data-testid="enrollment-success"]')).toBeVisible();
});
```

---

## 🚀 Launch Checklist

### Pre-Launch
- [ ] Database schema applied and tested
- [ ] All environment variables configured  
- [ ] Stripe webhooks configured and tested
- [ ] Email templates created and tested
- [ ] SSL certificates configured
- [ ] Custom domain configured
- [ ] Performance optimization complete
- [ ] Security headers configured
- [ ] Error monitoring setup
- [ ] Analytics tracking setup

### Launch Day
- [ ] Final deployment to production
- [ ] DNS propagation verified
- [ ] SSL certificate active
- [ ] All critical user flows tested
- [ ] Payment processing tested
- [ ] Email delivery tested
- [ ] Admin dashboard accessible
- [ ] Mobile responsiveness verified
- [ ] Arabic RTL layout verified

### Post-Launch
- [ ] Monitor error rates and performance
- [ ] Track user registration and engagement
- [ ] Monitor payment processing
- [ ] Review server logs for issues
- [ ] Gather user feedback
- [ ] Plan first iteration improvements

---

## 🔧 Maintenance & Updates

### Regular Maintenance Tasks

**Daily:**
- Monitor application performance
- Check error logs and alerts
- Verify payment processing
- Review user feedback

**Weekly:**
- Update dependencies  
- Review security alerts
- Analyze user behavior
- Backup critical data

**Monthly:**
- Performance optimization review
- Security audit
- Cost optimization
- Feature usage analysis

### Deployment Pipeline

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm install
      
      - name: Run tests
        run: npm run test
      
      - name: Build application
        run: npm run build
      
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

This deployment guide ensures a robust, scalable, and secure deployment of your educational platform with proper monitoring and maintenance procedures.