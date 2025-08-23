#!/usr/bin/env node

/**
 * Test Authentication API Endpoints
 * This script tests all tRPC authentication endpoints
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const TEST_USER = {
  email: 'test.auth@example.com',
  name: 'Auth Test User',
  password: 'testauth123',
  language: 'AR'
};

async function testAuthAPI() {
  console.log('🧪 Testing Authentication API Endpoints...');
  console.log('=' .repeat(60));

  let successCount = 0;
  let errorCount = 0;
  const testResults = [];

  // Test 1: User Registration
  console.log('\n🔐 Test 1: User Registration');
  console.log('-'.repeat(40));
  
  try {
    const response = await fetch('http://localhost:3000/api/trpc/auth.register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: TEST_USER.email,
        name: TEST_USER.name,
        password: TEST_USER.password,
        language: TEST_USER.language,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Registration successful');
      console.log(`   User: ${data.result?.data?.user?.email || 'N/A'}`);
      testResults.push({ test: 'Registration', status: 'PASS' });
      successCount++;
    } else {
      const errorData = await response.json();
      if (errorData.error?.message?.includes('User already registered')) {
        console.log('⚠️  User already exists (expected for repeat runs)');
        testResults.push({ test: 'Registration', status: 'SKIP' });
      } else {
        console.log(`❌ Registration failed: ${response.status}`);
        console.log(`   Error: ${JSON.stringify(errorData)}`);
        testResults.push({ test: 'Registration', status: 'FAIL', error: errorData });
        errorCount++;
      }
    }
  } catch (error) {
    console.log(`❌ Registration error: ${error.message}`);
    testResults.push({ test: 'Registration', status: 'ERROR', error: error.message });
    errorCount++;
  }

  // Test 2: User Login
  console.log('\n🔑 Test 2: User Login');
  console.log('-'.repeat(40));
  
  let authToken = null;
  try {
    const response = await fetch('http://localhost:3000/api/trpc/auth.login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: TEST_USER.email,
        password: TEST_USER.password,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Login successful');
      console.log(`   User: ${data.result?.data?.user?.email || 'N/A'}`);
      authToken = data.result?.data?.session?.access_token;
      if (authToken) {
        console.log('   ✅ Auth token received');
      }
      testResults.push({ test: 'Login', status: 'PASS' });
      successCount++;
    } else {
      const errorData = await response.json();
      console.log(`❌ Login failed: ${response.status}`);
      console.log(`   Error: ${JSON.stringify(errorData)}`);
      testResults.push({ test: 'Login', status: 'FAIL', error: errorData });
      errorCount++;
    }
  } catch (error) {
    console.log(`❌ Login error: ${error.message}`);
    testResults.push({ test: 'Login', status: 'ERROR', error: error.message });
    errorCount++;
  }

  // Test 3: Get Profile (Protected Route)
  if (authToken) {
    console.log('\n👤 Test 3: Get Profile (Protected)');
    console.log('-'.repeat(40));
    
    try {
      const response = await fetch('http://localhost:3000/api/trpc/auth.getProfile', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Profile retrieved successfully');
        console.log(`   Name: ${data.result?.data?.name || 'N/A'}`);
        console.log(`   Role: ${data.result?.data?.role || 'N/A'}`);
        console.log(`   Language: ${data.result?.data?.language || 'N/A'}`);
        testResults.push({ test: 'Get Profile', status: 'PASS' });
        successCount++;
      } else {
        const errorData = await response.json();
        console.log(`❌ Profile retrieval failed: ${response.status}`);
        console.log(`   Error: ${JSON.stringify(errorData)}`);
        testResults.push({ test: 'Get Profile', status: 'FAIL', error: errorData });
        errorCount++;
      }
    } catch (error) {
      console.log(`❌ Profile retrieval error: ${error.message}`);
      testResults.push({ test: 'Get Profile', status: 'ERROR', error: error.message });
      errorCount++;
    }

    // Test 4: Update Profile
    console.log('\n✏️  Test 4: Update Profile');
    console.log('-'.repeat(40));
    
    try {
      const response = await fetch('http://localhost:3000/api/trpc/auth.updateProfile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          bio: 'Updated bio for testing purposes',
          language: 'EN',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Profile updated successfully');
        console.log(`   Bio: ${data.result?.data?.bio || 'N/A'}`);
        console.log(`   Language: ${data.result?.data?.language || 'N/A'}`);
        testResults.push({ test: 'Update Profile', status: 'PASS' });
        successCount++;
      } else {
        const errorData = await response.json();
        console.log(`❌ Profile update failed: ${response.status}`);
        console.log(`   Error: ${JSON.stringify(errorData)}`);
        testResults.push({ test: 'Update Profile', status: 'FAIL', error: errorData });
        errorCount++;
      }
    } catch (error) {
      console.log(`❌ Profile update error: ${error.message}`);
      testResults.push({ test: 'Update Profile', status: 'ERROR', error: error.message });
      errorCount++;
    }

    // Test 5: Get Session
    console.log('\n🎫 Test 5: Get Session');
    console.log('-'.repeat(40));
    
    try {
      const response = await fetch('http://localhost:3000/api/trpc/auth.getSession', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Session retrieved successfully');
        console.log(`   Session exists: ${!!data.result?.data?.session}`);
        console.log(`   User ID: ${data.result?.data?.user?.id || 'N/A'}`);
        testResults.push({ test: 'Get Session', status: 'PASS' });
        successCount++;
      } else {
        const errorData = await response.json();
        console.log(`❌ Session retrieval failed: ${response.status}`);
        console.log(`   Error: ${JSON.stringify(errorData)}`);
        testResults.push({ test: 'Get Session', status: 'FAIL', error: errorData });
        errorCount++;
      }
    } catch (error) {
      console.log(`❌ Session retrieval error: ${error.message}`);
      testResults.push({ test: 'Get Session', status: 'ERROR', error: error.message });
      errorCount++;
    }
  } else {
    console.log('\n⏭️  Skipping protected route tests (no auth token)');
    testResults.push({ test: 'Get Profile', status: 'SKIP', reason: 'No auth token' });
    testResults.push({ test: 'Update Profile', status: 'SKIP', reason: 'No auth token' });
    testResults.push({ test: 'Get Session', status: 'SKIP', reason: 'No auth token' });
  }

  // Test 6: Password Reset Request
  console.log('\n🔄 Test 6: Password Reset Request');
  console.log('-'.repeat(40));
  
  try {
    const response = await fetch('http://localhost:3000/api/trpc/auth.resetPassword', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: TEST_USER.email,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Password reset request sent successfully');
      console.log('   Check email for reset instructions');
      testResults.push({ test: 'Password Reset', status: 'PASS' });
      successCount++;
    } else {
      const errorData = await response.json();
      console.log(`❌ Password reset failed: ${response.status}`);
      console.log(`   Error: ${JSON.stringify(errorData)}`);
      testResults.push({ test: 'Password Reset', status: 'FAIL', error: errorData });
      errorCount++;
    }
  } catch (error) {
    console.log(`❌ Password reset error: ${error.message}`);
    testResults.push({ test: 'Password Reset', status: 'ERROR', error: error.message });
    errorCount++;
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📋 AUTHENTICATION API TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`✅ Tests passed: ${successCount}`);
  console.log(`❌ Tests failed: ${errorCount}`);
  console.log(`⏭️  Tests skipped: ${testResults.filter(r => r.status === 'SKIP').length}`);

  console.log('\n📊 Detailed Results:');
  testResults.forEach((result, index) => {
    const status = result.status === 'PASS' ? '✅' : 
                   result.status === 'FAIL' ? '❌' : 
                   result.status === 'ERROR' ? '🚨' : '⏭️';
    console.log(`   ${index + 1}. ${status} ${result.test}`);
    if (result.reason) {
      console.log(`      Reason: ${result.reason}`);
    }
  });

  if (errorCount === 0 && successCount > 0) {
    console.log('\n🎉 All authentication API endpoints working correctly!');
    console.log('✅ Your authentication system is ready for production');
  } else if (successCount > errorCount) {
    console.log('\n⚠️  Most endpoints working, but some issues detected');
    console.log('🔧 Review the failed tests and fix the issues');
  } else {
    console.log('\n❌ Significant issues with authentication API');
    console.log('🔧 Check server logs and tRPC configuration');
  }

  console.log('\n💡 Note: Make sure the development server is running (npm run dev)');

  return errorCount === 0 && successCount > 0;
}

// Run the script
if (require.main === module) {
  testAuthAPI()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { testAuthAPI };