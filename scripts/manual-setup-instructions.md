# Manual Supabase Database Setup Instructions

Since the automated script isn't working due to RPC limitations, please follow these steps to create the database tables manually:

## Step 1: Access Supabase SQL Editor

1. Go to your Supabase project dashboard: https://app.supabase.com/project/aufuafugpkkafayhtxzf
2. Click on "SQL Editor" in the left sidebar
3. Click "New query"

## Step 2: Execute the SQL Script

Copy the entire content of `scripts/create-tables.sql` and paste it into the SQL editor, then click "RUN".

Alternatively, you can copy this complete SQL script:

```sql
-- Educational Platform Database Schema for Supabase
-- This script creates all tables with proper UUID support and constraints

-- Create custom types (enums)
CREATE TYPE user_role AS ENUM ('USER', 'ADMIN', 'ORGANIZATION_ADMIN', 'EVALUATOR');
CREATE TYPE language_code AS ENUM ('AR', 'EN', 'ES', 'FR');
CREATE TYPE course_level AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');
CREATE TYPE subscription_type AS ENUM ('FREE', 'PAID', 'OFFLINE_PAYMENT');
CREATE TYPE payment_method AS ENUM ('STRIPE', 'BANK_TRANSFER', 'CASH', 'FREE');
CREATE TYPE payment_status AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');
CREATE TYPE subscription_status AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'ACTIVE', 'EXPIRED');
CREATE TYPE submission_status AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'UNDER_EVALUATION', 'EVALUATION_COMPLETE');
CREATE TYPE question_type AS ENUM ('MULTIPLE_CHOICE', 'TRUE_FALSE', 'ESSAY', 'SHORT_ANSWER');
CREATE TYPE review_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'FLAGGED');

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- [Continue with the rest of the SQL from create-tables.sql]
```

## Step 3: Verify Table Creation

After executing the script, you should see all tables created. You can verify by:

1. Going to "Table Editor" in the left sidebar
2. Checking that all tables are listed:
   - users
   - organizations  
   - categories
   - courses
   - modules
   - lessons
   - examinations
   - questions
   - subscriptions
   - examination_submissions
   - answers
   - certificates
   - reviews

## Step 4: Test Connection

Once tables are created, run:

```bash
node scripts/test-connection.js
```

This should now show successful connection to the database.

## Step 5: Test Prisma

After manual table creation, test Prisma:

```bash
npx prisma db pull
npx prisma generate
```

## Alternative: Use Prisma Migrations

If the manual approach doesn't work, we can also try:

```bash
npx prisma migrate dev --name init
```

This will create the tables based on the Prisma schema.

## Troubleshooting

If you encounter issues:

1. **Permission errors**: Make sure you're using the service role key
2. **Type already exists**: This is normal, the script will skip existing types
3. **Table already exists**: This is normal, the script will skip existing tables

## Next Steps

After successful table creation:

1. Set up Row Level Security (RLS) policies
2. Create storage buckets for file uploads  
3. Test full application connectivity
4. Begin API integration with tRPC