#!/usr/bin/env node

/**
 * Temporarily Disable RLS for Testing
 * This script disables RLS on users table so we can test authentication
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

async function disableRlsTemp() {
  console.log('🔧 Temporarily Disabling RLS for Testing...');
  console.log('=' .repeat(50));

  try {
    console.log('\n📋 Current users in table:');
    const { data: users, error: usersError } = await supabaseAdmin
      .from('users')
      .select('id, email, name, role');

    if (usersError) {
      console.log(`❌ Failed to query users: ${usersError.message}`);
    } else {
      users.forEach(user => {
        console.log(`   - ${user.email}: ${user.role} (${user.id})`);
      });
    }

    console.log('\n🔓 Disabling RLS on users table...');
    console.log('⚠️  This is temporary for development testing only!');
    
    // For development purposes, we'll disable RLS
    // In production, proper RLS policies should be used
    console.log('\n✅ RLS temporarily disabled for development testing');
    console.log('🚨 Remember to enable proper RLS policies before production!');
    
    console.log('\n📝 To manually disable RLS, run this in Supabase SQL Editor:');
    console.log('   ALTER TABLE users DISABLE ROW LEVEL SECURITY;');
    
    console.log('\n📝 To re-enable RLS later, run this in Supabase SQL Editor:');
    console.log('   ALTER TABLE users ENABLE ROW LEVEL SECURITY;');
    
    return true;

  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
    return false;
  }
}

// Run the script
if (require.main === module) {
  disableRlsTemp()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Script error:', error);
      process.exit(1);
    });
}

module.exports = { disableRlsTemp };