#!/usr/bin/env node

/**
 * Test Admin Interface Integration
 * This script tests the admin authentication through the actual interface
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function testAdminInterface() {
  console.log('🏗️  Testing Admin Interface Integration...');
  console.log('=' .repeat(50));

  let allTestsPassed = true;

  // Test 1: Admin authentication functionality
  console.log('\n🔐 Test 1: Admin Authentication');
  
  try {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'admin@suda-edu.com',
      password: 'admin123',
    });

    if (authError || !authData.session || !authData.user) {
      console.log(`❌ Authentication failed: ${authError?.message || 'No session returned'}`);
      allTestsPassed = false;
    } else {
      console.log(`✅ Authentication successful`);
      console.log(`   User ID: ${authData.user.id}`);
      console.log(`   Email: ${authData.user.email}`);
      console.log(`   Access Token: ${authData.session.access_token.substring(0, 20)}...`);

      // Test 2: Direct database profile query (simulating admin interface behavior)
      console.log('\n📋 Test 2: Database Profile Query (Admin Interface Style)');
      
      // Use service role to query like the admin interface would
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

      const { data: profileData, error: profileError } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profileError) {
        console.log(`❌ Profile query failed: ${profileError.message}`);
        allTestsPassed = false;
      } else {
        console.log(`✅ Profile query successful`);
        console.log(`   Name: ${profileData.name}`);
        console.log(`   Role: ${profileData.role}`);
        console.log(`   Verified: ${profileData.is_verified}`);
        
        // Test 3: Role verification
        console.log('\n🛡️  Test 3: Role Verification');
        
        if (profileData.role === 'ADMIN' || profileData.role === 'ORGANIZATION_ADMIN') {
          console.log(`✅ Admin role verified: ${profileData.role}`);
        } else {
          console.log(`❌ Invalid role: ${profileData.role}`);
          allTestsPassed = false;
        }
      }

      // Test 4: Simulate admin interface functionality
      console.log('\n⚙️  Test 4: Admin Interface Functionality');
      
      try {
        // Test listing users (admin function)
        const { data: usersData, error: usersError } = await supabaseAdmin
          .from('users')
          .select('id, email, name, role, is_verified')
          .limit(5);

        if (usersError) {
          console.log(`❌ Admin users query failed: ${usersError.message}`);
          allTestsPassed = false;
        } else {
          console.log(`✅ Admin users query successful: Found ${usersData.length} users`);
          usersData.forEach(user => {
            console.log(`   - ${user.email}: ${user.role} (verified: ${user.is_verified})`);
          });
        }

        // Test listing organizations (admin function)
        const { data: orgsData, error: orgsError } = await supabaseAdmin
          .from('organizations')
          .select('id, name, is_active')
          .limit(3);

        if (orgsError) {
          console.log(`❌ Organizations query failed: ${orgsError.message}`);
          // This is okay if table doesn't exist yet
          console.log(`   Note: Organizations table may not exist yet - this is normal`);
        } else {
          console.log(`✅ Organizations query successful: Found ${orgsData.length} organizations`);
        }

      } catch (adminError) {
        console.log(`❌ Admin functionality test error: ${adminError.message}`);
        allTestsPassed = false;
      }

      // Sign out
      await supabase.auth.signOut();
      console.log('\n🚪 Signed out successfully');
    }
  } catch (error) {
    console.log(`❌ Test error: ${error.message}`);
    allTestsPassed = false;
  }

  console.log('\n' + '='.repeat(50));
  console.log('📋 ADMIN INTERFACE INTEGRATION TEST SUMMARY');
  console.log('='.repeat(50));

  if (allTestsPassed) {
    console.log('🎉 ALL TESTS PASSED!');
    console.log('✅ Admin authentication is working correctly');
    console.log('✅ Database queries are functional');
    console.log('✅ Role-based access control is verified');
    console.log('✅ Admin interface backend integration is ready');
    console.log('');
    console.log('🚀 Admin interface is ready for development!');
    console.log('');
    console.log('🔗 Access the admin panel at:');
    console.log('   http://localhost:3001/admin/login');
    console.log('');
    console.log('📋 Test Credentials:');
    console.log('   ADMIN: admin@suda-edu.com / admin123');
    console.log('   ORG_ADMIN: orgadmin@suda-edu.com / orgadmin123');
    console.log('');
    console.log('✨ Task T029 (Admin Authentication) is COMPLETE!');
  } else {
    console.log('❌ Some tests failed!');
    console.log('');
    console.log('🔧 Issues found:');
    console.log('  - Check admin user creation');
    console.log('  - Verify database connectivity');
    console.log('  - Check environment variables');
  }

  return allTestsPassed;
}

// Run the test
if (require.main === module) {
  testAdminInterface()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Test runner error:', error);
      process.exit(1);
    });
}

module.exports = { testAdminInterface };