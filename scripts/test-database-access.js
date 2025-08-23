#!/usr/bin/env node

/**
 * Test Database Access
 * This script tests direct database access to diagnose authentication issues
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

const supabasePublic = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function testDatabaseAccess() {
  console.log('🔍 Testing Database Access...');
  console.log('=' .repeat(50));

  // Test 1: Admin client access to users table
  console.log('\n🔧 Test 1: Service Role Access to Users Table');
  try {
    const { data: usersData, error: usersError } = await supabaseAdmin
      .from('users')
      .select('*')
      .limit(5);

    if (usersError) {
      console.log(`❌ Admin query failed: ${usersError.message}`);
      console.log(`   Code: ${usersError.code}`);
      console.log(`   Details: ${usersError.details}`);
      console.log(`   Hint: ${usersError.hint}`);
    } else {
      console.log(`✅ Admin query successful: Found ${usersData.length} users`);
      usersData.forEach(user => {
        console.log(`   - ${user.email} (${user.role})`);
      });
    }
  } catch (error) {
    console.log(`❌ Admin query error: ${error.message}`);
  }

  // Test 2: Check if admin users exist
  console.log('\n👤 Test 2: Verify Admin Users Exist');
  try {
    const { data: adminData, error: adminError } = await supabaseAdmin
      .from('users')
      .select('*')
      .in('email', ['admin@suda-edu.com', 'orgadmin@suda-edu.com']);

    if (adminError) {
      console.log(`❌ Admin user query failed: ${adminError.message}`);
    } else {
      console.log(`✅ Found ${adminData.length} admin users`);
      adminData.forEach(user => {
        console.log(`   - ${user.email}: ${user.role} (verified: ${user.is_verified})`);
      });
    }
  } catch (error) {
    console.log(`❌ Admin user query error: ${error.message}`);
  }

  // Test 3: Test authentication flow
  console.log('\n🔐 Test 3: Authentication Flow');
  try {
    const { data: authData, error: authError } = await supabasePublic.auth.signInWithPassword({
      email: 'admin@suda-edu.com',
      password: 'admin123',
    });

    if (authError) {
      console.log(`❌ Authentication failed: ${authError.message}`);
    } else {
      console.log(`✅ Authentication successful`);
      console.log(`   User ID: ${authData.user.id}`);
      console.log(`   Access Token: ${authData.session.access_token.substring(0, 20)}...`);
      
      // Test 4: Use token to query profile
      console.log('\n🪪 Test 4: Token-based Profile Query');
      
      // Create authenticated client
      const supabaseAuth = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        {
          global: {
            headers: {
              Authorization: `Bearer ${authData.session.access_token}`
            }
          }
        }
      );

      const { data: profileData, error: profileError } = await supabaseAuth
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profileError) {
        console.log(`❌ Profile query failed: ${profileError.message}`);
        console.log(`   Code: ${profileError.code}`);
        console.log(`   Details: ${profileError.details}`);
      } else {
        console.log(`✅ Profile query successful`);
        console.log(`   Name: ${profileData.name}`);
        console.log(`   Role: ${profileData.role}`);
        console.log(`   Email: ${profileData.email}`);
      }

      // Sign out
      await supabasePublic.auth.signOut();
    }
  } catch (error) {
    console.log(`❌ Authentication test error: ${error.message}`);
  }

  // Test 5: Check RLS policies
  console.log('\n🛡️  Test 5: RLS Policy Check');
  try {
    const { data: rlsData, error: rlsError } = await supabaseAdmin
      .from('pg_policies')
      .select('*')
      .eq('tablename', 'users');

    if (rlsError) {
      console.log(`❌ RLS policy query failed: ${rlsError.message}`);
    } else {
      console.log(`✅ Found ${rlsData.length} RLS policies for users table`);
      rlsData.forEach(policy => {
        console.log(`   - ${policy.policyname}: ${policy.cmd} (${policy.permissive})`);
      });
    }
  } catch (error) {
    console.log(`❌ RLS policy check error: ${error.message}`);
  }

  console.log('\n' + '='.repeat(50));
  console.log('📋 DATABASE ACCESS TEST COMPLETE');
  console.log('='.repeat(50));
}

// Run the test
if (require.main === module) {
  testDatabaseAccess()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Test runner error:', error);
      process.exit(1);
    });
}

module.exports = { testDatabaseAccess };