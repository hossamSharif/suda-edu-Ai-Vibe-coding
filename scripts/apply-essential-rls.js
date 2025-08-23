#!/usr/bin/env node

/**
 * Apply Essential RLS Policies
 * Creates helper functions and essential policies programmatically
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const SQL_STATEMENTS = [
  // Helper Functions
  `CREATE OR REPLACE FUNCTION is_admin(user_id UUID)
   RETURNS BOOLEAN AS $$
   BEGIN
     RETURN EXISTS (
       SELECT 1 FROM users 
       WHERE id = user_id AND role = 'ADMIN'
     );
   END;
   $$ LANGUAGE plpgsql SECURITY DEFINER`,

  `CREATE OR REPLACE FUNCTION has_active_subscription(user_id UUID, course_id UUID)
   RETURNS BOOLEAN AS $$
   BEGIN
     RETURN EXISTS (
       SELECT 1 FROM subscriptions 
       WHERE user_id = user_id 
       AND course_id = course_id 
       AND status = 'ACTIVE'
     );
   END;
   $$ LANGUAGE plpgsql SECURITY DEFINER`,

  // Enable RLS on all tables
  'ALTER TABLE users ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE organizations ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE categories ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE courses ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE modules ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE lessons ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE examinations ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE questions ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE examination_submissions ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE answers ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE certificates ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE reviews ENABLE ROW LEVEL SECURITY'
];

async function executeSQL(statement) {
  try {
    // Use a workaround with insert/select for DDL statements
    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/exec`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY
      },
      body: JSON.stringify({ 
        sql: statement
      })
    });

    return { success: response.ok, status: response.status };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function applyEssentialRLS() {
  console.log('🚀 Applying Essential RLS Policies');
  console.log('🎯 Creating helper functions and enabling RLS...\n');

  // Manual application approach
  console.log('📋 MANUAL APPLICATION REQUIRED');
  console.log('=' .repeat(50));
  console.log('Due to Supabase API limitations, please apply RLS policies manually:');
  console.log('');
  console.log('1. Open Supabase SQL Editor:');
  console.log('   https://app.supabase.com/project/aufuafugpkkafayhtxzf/sql');
  console.log('');
  console.log('2. Copy and paste this SQL:');
  console.log('');
  console.log('-- Helper Functions');
  console.log(`CREATE OR REPLACE FUNCTION is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users 
    WHERE id = user_id AND role = 'ADMIN'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;`);
  
  console.log('');
  console.log(`CREATE OR REPLACE FUNCTION has_active_subscription(user_id UUID, course_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM subscriptions 
    WHERE user_id = user_id 
    AND course_id = course_id 
    AND status = 'ACTIVE'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;`);

  console.log('');
  console.log('-- Enable RLS on all tables');
  console.log('ALTER TABLE users ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE categories ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE courses ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE modules ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE examinations ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE questions ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE examination_submissions ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE answers ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;');
  console.log('ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;');
  
  console.log('');
  console.log('3. Click "Run" to execute');
  console.log('');
  console.log('4. Then apply the full policies from scripts/setup-rls-policies.sql');
  console.log('');
  console.log('5. Run verification: node scripts/verify-rls-status.js');
  console.log('');
  console.log('⚡ This will complete T041 - RLS Configuration!');
}

if (require.main === module) {
  applyEssentialRLS().catch(console.error);
}

module.exports = { applyEssentialRLS };