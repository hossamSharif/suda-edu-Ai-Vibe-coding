#!/usr/bin/env node

/**
 * Verify RLS Status on Supabase Database
 * This script checks if RLS policies are properly configured
 */

const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const EXPECTED_TABLES = [
  'users', 'organizations', 'categories', 'courses', 
  'modules', 'lessons', 'examinations', 'questions',
  'subscriptions', 'examination_submissions', 'answers', 
  'certificates', 'reviews'
];

async function verifyRLSStatus() {
  console.log('🔍 VERIFYING RLS STATUS');
  console.log('=' .repeat(50));
  console.log('📊 Database:', process.env.NEXT_PUBLIC_SUPABASE_URL);
  console.log('🔑 Using service role key');
  console.log('');

  let allGood = true;
  const issues = [];

  try {
    // Test 1: Basic connectivity
    console.log('🧪 Test 1: Database Connectivity');
    const { data: connectTest, error: connectError } = await supabase
      .from('users')
      .select('count')
      .limit(0);
      
    if (connectError) {
      console.log('❌ Database connection failed:', connectError.message);
      allGood = false;
      issues.push('Database connectivity issue');
      return;
    } else {
      console.log('✅ Database connection successful');
    }

    // Test 2: Check if all expected tables exist
    console.log('\n🧪 Test 2: Table Existence');
    for (const table of EXPECTED_TABLES) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('count')
          .limit(0);
          
        if (error) {
          console.log(`❌ Table "${table}" not accessible:`, error.message);
          allGood = false;
          issues.push(`Table ${table} missing or not accessible`);
        } else {
          console.log(`✅ Table "${table}" exists and accessible`);
        }
      } catch (tableError) {
        console.log(`❌ Table "${table}" error:`, tableError.message);
        allGood = false;
        issues.push(`Table ${table} has issues`);
      }
    }

    // Test 3: Check RLS enforcement
    console.log('\n🧪 Test 3: RLS Policy Enforcement');
    
    // Create a client with anon key (no auth)
    const anonClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    // Test anonymous access to users table (should be restricted)
    const { data: anonUsers, error: anonError } = await anonClient
      .from('users')
      .select('*')
      .limit(1);

    if (anonUsers && anonUsers.length > 0) {
      console.log('⚠️  Anonymous user can access users table - RLS may not be configured');
      allGood = false;
      issues.push('RLS not properly configured on users table');
    } else {
      console.log('✅ Anonymous access to users table properly restricted');
    }

    // Test anonymous access to public courses (should work)
    const { data: publicCourses, error: coursesError } = await anonClient
      .from('courses')
      .select('*')
      .eq('is_public', true)
      .limit(1);

    if (coursesError && coursesError.code !== 'PGRST116') {
      console.log('⚠️  Anonymous access to public courses failed:', coursesError.message);
      console.log('🔍 This might indicate RLS is too restrictive or not configured');
    } else {
      console.log('✅ Anonymous access to public courses working correctly');
    }

    // Test 4: Check for helper functions
    console.log('\n🧪 Test 4: Helper Functions');
    
    try {
      const { data: adminTest, error: adminError } = await supabase
        .rpc('is_admin', { user_id: '00000000-0000-0000-0000-000000000000' });
        
      if (adminError) {
        console.log('❌ is_admin function not available:', adminError.message);
        allGood = false;
        issues.push('Helper function is_admin missing');
      } else {
        console.log('✅ Helper function is_admin working');
      }
    } catch (funcError) {
      console.log('❌ Helper function test failed:', funcError.message);
      allGood = false;
      issues.push('Helper functions not available');
    }

    // Test 5: Basic CRUD operations with service role
    console.log('\n🧪 Test 5: Service Role Operations');
    
    try {
      // Test insert (should work with service role)
      const testUser = {
        id: '00000000-0000-0000-0000-000000000001',
        name: 'Test User',
        email: 'test@example.com',
        role: 'USER'
      };

      const { data: insertData, error: insertError } = await supabase
        .from('users')
        .insert(testUser)
        .select();

      if (insertError && !insertError.message.includes('duplicate')) {
        console.log('⚠️  Service role insert test failed:', insertError.message);
      } else {
        console.log('✅ Service role can perform insert operations');
        
        // Clean up test data
        await supabase
          .from('users')
          .delete()
          .eq('id', testUser.id);
      }
    } catch (crudError) {
      console.log('❌ Service role CRUD test failed:', crudError.message);
      allGood = false;
      issues.push('Service role operations limited');
    }

    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('📋 RLS VERIFICATION SUMMARY');
    console.log('='.repeat(50));

    if (allGood) {
      console.log('🎉 ALL TESTS PASSED!');
      console.log('✅ RLS policies appear to be properly configured');
      console.log('✅ Database security is working as expected');
      console.log('🚀 Ready to proceed with T044 - tRPC setup');
    } else {
      console.log('⚠️  ISSUES DETECTED:');
      issues.forEach((issue, index) => {
        console.log(`   ${index + 1}. ${issue}`);
      });
      console.log('');
      console.log('🔧 ACTION REQUIRED:');
      console.log('   1. Apply RLS policies using RLS-APPLICATION-GUIDE.md');
      console.log('   2. Run this verification script again');
      console.log('   3. Proceed with development once all tests pass');
    }

  } catch (error) {
    console.error('❌ Verification failed with error:', error);
    console.log('🔧 Check your Supabase configuration and try again');
  }
}

// Run verification
if (require.main === module) {
  verifyRLSStatus().catch(console.error);
}

module.exports = { verifyRLSStatus };