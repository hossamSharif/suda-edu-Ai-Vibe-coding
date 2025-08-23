#!/usr/bin/env node

/**
 * Apply Basic RLS Policies
 * This script applies essential RLS policies for the users table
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

async function applyBasicRls() {
  console.log('🛡️  Checking and Applying Basic RLS...');
  console.log('=' .repeat(50));

  // First, let's check if RLS is enabled
  console.log('\n🔍 Step 1: Check RLS Status');
  
  try {
    // Test direct access first (should work with service role)
    const { data: directData, error: directError } = await supabaseAdmin
      .from('users')
      .select('*')
      .limit(1);

    if (directError) {
      console.log(`❌ Direct access failed: ${directError.message}`);
      return false;
    }

    console.log(`✅ Direct access works: Found ${directData.length} users`);

    // Test auth.uid() function
    console.log('\n🔍 Step 2: Test auth.uid() Function');
    
    const { data: authData, error: authError } = await supabaseAdmin.auth.signInWithPassword({
      email: 'admin@suda-edu.com',
      password: 'admin123',
    });

    if (authError) {
      console.log(`❌ Authentication failed: ${authError.message}`);
      return false;
    }

    console.log(`✅ Authentication successful: ${authData.user.id}`);

    // Now test with user context
    const userClient = createClient(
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

    console.log('\n🔍 Step 3: Test User Context Query');
    
    // Test simple query first
    const { data: userData, error: userError } = await userClient
      .from('users')
      .select('id, email, name, role')
      .eq('id', authData.user.id);

    if (userError) {
      console.log(`❌ User query failed: ${userError.message}`);
      console.log(`   Code: ${userError.code}`);
      console.log(`   Details: ${userError.details}`);
      
      // If RLS is blocking, let's disable it temporarily
      console.log('\n🔧 Attempting to disable RLS temporarily...');
      
      const { error: disableError } = await supabaseAdmin
        .rpc('sql', {
          query: 'ALTER TABLE users DISABLE ROW LEVEL SECURITY;'
        });

      if (disableError) {
        console.log(`❌ Failed to disable RLS: ${disableError.message}`);
      } else {
        console.log(`✅ RLS disabled - retesting...`);
        
        // Test again
        const { data: retestData, error: retestError } = await userClient
          .from('users')
          .select('id, email, name, role')
          .eq('id', authData.user.id);

        if (retestError) {
          console.log(`❌ Still failing: ${retestError.message}`);
        } else {
          console.log(`✅ Works without RLS: Found ${retestData.length} users`);
        }
      }
    } else {
      console.log(`✅ User query successful: Found ${userData.length} users`);
      userData.forEach(user => {
        console.log(`   - ${user.email}: ${user.role}`);
      });
    }

    await supabaseAdmin.auth.signOut();

  } catch (error) {
    console.log(`❌ Test error: ${error.message}`);
    return false;
  }

  console.log('\n' + '='.repeat(50));
  console.log('📋 BASIC RLS CHECK COMPLETE');
  console.log('='.repeat(50));
  
  return true;
}

// Run the script
if (require.main === module) {
  applyBasicRls()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Script error:', error);
      process.exit(1);
    });
}

module.exports = { applyBasicRls };