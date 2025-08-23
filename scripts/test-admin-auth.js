#!/usr/bin/env node

/**
 * Test Admin Authentication System
 * This script tests the admin authentication and role-based access
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const TEST_USERS = [
  {
    email: 'admin@suda-edu.com',
    password: 'admin123',
    expectedRole: 'ADMIN',
  },
  {
    email: 'orgadmin@suda-edu.com',
    password: 'orgadmin123',
    expectedRole: 'ORGANIZATION_ADMIN',
  },
];

async function testAdminAuthentication() {
  console.log('🧪 Testing Admin Authentication System...');
  console.log('=' .repeat(50));

  let allTestsPassed = true;

  for (const testUser of TEST_USERS) {
    console.log(`\n👤 Testing user: ${testUser.email}`);
    
    try {
      // Test 1: Authentication
      console.log('🔐 Test 1: Authentication');
      
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: testUser.email,
        password: testUser.password,
      });

      if (authError || !authData.session || !authData.user) {
        console.log(`❌ Authentication failed: ${authError?.message || 'No session returned'}`);
        allTestsPassed = false;
        continue;
      }

      console.log(`✅ Authentication successful`);
      console.log(`   User ID: ${authData.user.id}`);
      console.log(`   Email: ${authData.user.email}`);

      // Test 2: Profile verification
      console.log('📋 Test 2: Profile Verification');
      
      try {
        const profileResponse = await fetch('http://localhost:3000/api/trpc/auth.getProfile', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${authData.session.access_token}`,
            'Content-Type': 'application/json',
          },
        });

        console.log(`   Status: ${profileResponse.status} ${profileResponse.statusText}`);
        
        if (!profileResponse.ok) {
          const errorText = await profileResponse.text();
          console.log(`❌ Profile fetch failed: ${profileResponse.status} ${profileResponse.statusText}`);
          console.log(`   Error details: ${errorText.substring(0, 200)}...`);
          allTestsPassed = false;
        } else {
          const profileData = await profileResponse.json();
          const user = profileData.result?.data;
          
          if (user) {
            console.log(`✅ Profile fetched successfully`);
            console.log(`   Name: ${user.name}`);
            console.log(`   Role: ${user.role}`);
            console.log(`   Verified: ${user.is_verified}`);
            
            // Test 3: Role verification
            console.log('🛡️  Test 3: Role Verification');
            
            if (user.role === testUser.expectedRole) {
              console.log(`✅ Role verification passed: ${user.role}`);
            } else {
              console.log(`❌ Role mismatch: expected ${testUser.expectedRole}, got ${user.role}`);
              allTestsPassed = false;
            }
            
            // Test admin access
            if (user.role === 'ADMIN' || user.role === 'ORGANIZATION_ADMIN') {
              console.log(`✅ Admin access granted`);
            } else {
              console.log(`❌ Admin access denied`);
              allTestsPassed = false;
            }
          } else {
            console.log(`❌ No user data in profile response`);
            allTestsPassed = false;
          }
        }
      } catch (profileError) {
        console.log(`❌ Profile verification error: ${profileError.message}`);
        allTestsPassed = false;
      }

      // Test 4: Sign out
      console.log('🚪 Test 4: Sign Out');
      
      const { error: signOutError } = await supabase.auth.signOut();
      
      if (signOutError) {
        console.log(`❌ Sign out failed: ${signOutError.message}`);
        allTestsPassed = false;
      } else {
        console.log(`✅ Sign out successful`);
      }

    } catch (error) {
      console.log(`❌ Unexpected error: ${error.message}`);
      allTestsPassed = false;
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log('📋 ADMIN AUTHENTICATION TEST SUMMARY');
  console.log('='.repeat(50));

  if (allTestsPassed) {
    console.log('🎉 ALL TESTS PASSED!');
    console.log('✅ Admin authentication system is working correctly');
    console.log('✅ Role-based access control is functional');
    console.log('✅ Supabase integration is successful');
    console.log('');
    console.log('🚀 Ready for admin interface development!');
    console.log('');
    console.log('🔗 Access the admin panel at:');
    console.log('   http://localhost:3000/admin/login');
    console.log('');
    console.log('📋 Test Credentials:');
    TEST_USERS.forEach(user => {
      console.log(`   ${user.expectedRole}: ${user.email} / ${user.password}`);
    });
  } else {
    console.log('❌ Some tests failed!');
    console.log('');
    console.log('🔧 Troubleshooting:');
    console.log('  1. Make sure the development server is running (npm run dev)');
    console.log('  2. Verify Supabase connection is working');
    console.log('  3. Check that admin users were created successfully');
    console.log('  4. Ensure RLS policies are applied correctly');
  }

  return allTestsPassed;
}

// Run the test
if (require.main === module) {
  testAdminAuthentication()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Test runner error:', error);
      process.exit(1);
    });
}

module.exports = { testAdminAuthentication };