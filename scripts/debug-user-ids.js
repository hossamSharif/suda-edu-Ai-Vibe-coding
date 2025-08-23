#!/usr/bin/env node

/**
 * Debug User ID Mismatch
 * This script checks for mismatches between auth users and database users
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

async function debugUserIds() {
  console.log('🔍 Debugging User ID Mismatch...');
  console.log('=' .repeat(50));

  // Step 1: Get auth users
  console.log('\n👥 Step 1: Get Auth Users');
  try {
    const { data: authUsers, error: authError } = await supabaseAdmin.auth.admin.listUsers();
    
    if (authError) {
      console.log(`❌ Failed to get auth users: ${authError.message}`);
      return;
    }

    console.log(`✅ Found ${authUsers.users.length} auth users:`);
    authUsers.users.forEach(user => {
      console.log(`   - ${user.email}: ${user.id}`);
    });

    // Step 2: Get database users
    console.log('\n💾 Step 2: Get Database Users');
    const { data: dbUsers, error: dbError } = await supabaseAdmin
      .from('users')
      .select('id, email, name, role');

    if (dbError) {
      console.log(`❌ Failed to get database users: ${dbError.message}`);
      return;
    }

    console.log(`✅ Found ${dbUsers.length} database users:`);
    dbUsers.forEach(user => {
      console.log(`   - ${user.email}: ${user.id} (${user.role})`);
    });

    // Step 3: Compare IDs
    console.log('\n🔍 Step 3: ID Comparison');
    const adminAuthUser = authUsers.users.find(u => u.email === 'admin@suda-edu.com');
    const adminDbUser = dbUsers.find(u => u.email === 'admin@suda-edu.com');

    if (adminAuthUser && adminDbUser) {
      console.log(`Auth ID:  ${adminAuthUser.id}`);
      console.log(`DB ID:    ${adminDbUser.id}`);
      console.log(`Match:    ${adminAuthUser.id === adminDbUser.id ? '✅' : '❌'}`);

      if (adminAuthUser.id !== adminDbUser.id) {
        console.log('\n🔧 Step 4: Fix ID Mismatch');
        
        // Update database user with correct auth ID
        const { data: updateData, error: updateError } = await supabaseAdmin
          .from('users')
          .update({ id: adminAuthUser.id })
          .eq('email', 'admin@suda-edu.com')
          .select();

        if (updateError) {
          console.log(`❌ Failed to update admin user ID: ${updateError.message}`);
          
          // Alternative: delete and recreate
          console.log('\n🔄 Trying delete and recreate approach...');
          
          // Delete existing database user
          const { error: deleteError } = await supabaseAdmin
            .from('users')
            .delete()
            .eq('email', 'admin@suda-edu.com');

          if (deleteError) {
            console.log(`❌ Failed to delete existing user: ${deleteError.message}`);
          } else {
            // Create new user with correct ID
            const { data: newUser, error: createError } = await supabaseAdmin
              .from('users')
              .insert({
                id: adminAuthUser.id,
                email: 'admin@suda-edu.com',
                name: 'System Administrator',
                role: 'ADMIN',
                is_verified: true,
                language: 'AR',
              })
              .select()
              .single();

            if (createError) {
              console.log(`❌ Failed to create new user: ${createError.message}`);
            } else {
              console.log(`✅ Successfully recreated admin user: ${newUser.id}`);
            }
          }
        } else {
          console.log(`✅ Successfully updated admin user ID`);
        }

        // Do the same for org admin
        const orgAuthUser = authUsers.users.find(u => u.email === 'orgadmin@suda-edu.com');
        const orgDbUser = dbUsers.find(u => u.email === 'orgadmin@suda-edu.com');

        if (orgAuthUser && orgDbUser && orgAuthUser.id !== orgDbUser.id) {
          console.log('\n🔧 Fixing org admin ID mismatch...');
          
          const { error: orgDeleteError } = await supabaseAdmin
            .from('users')
            .delete()
            .eq('email', 'orgadmin@suda-edu.com');

          if (!orgDeleteError) {
            const { data: newOrgUser, error: orgCreateError } = await supabaseAdmin
              .from('users')
              .insert({
                id: orgAuthUser.id,
                email: 'orgadmin@suda-edu.com',
                name: 'Organization Administrator',
                role: 'ORGANIZATION_ADMIN',
                is_verified: true,
                language: 'AR',
              })
              .select()
              .single();

            if (orgCreateError) {
              console.log(`❌ Failed to create new org user: ${orgCreateError.message}`);
            } else {
              console.log(`✅ Successfully recreated org admin user: ${newOrgUser.id}`);
            }
          }
        }
      }
    } else {
      console.log('❌ Could not find admin users for comparison');
    }

  } catch (error) {
    console.log(`❌ Debug error: ${error.message}`);
  }

  console.log('\n' + '='.repeat(50));
  console.log('📋 USER ID DEBUG COMPLETE');
  console.log('='.repeat(50));
}

// Run the debug
if (require.main === module) {
  debugUserIds()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Debug runner error:', error);
      process.exit(1);
    });
}

module.exports = { debugUserIds };