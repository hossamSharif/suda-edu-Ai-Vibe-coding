#!/usr/bin/env node

/**
 * Create Admin Users in Supabase
 * This script creates test admin users for development
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

const ADMIN_USERS = [
  {
    email: 'admin@suda-edu.com',
    password: 'admin123',
    name: 'System Administrator',
    role: 'ADMIN',
  },
  {
    email: 'orgadmin@suda-edu.com', 
    password: 'orgadmin123',
    name: 'Organization Administrator',
    role: 'ORGANIZATION_ADMIN',
  },
];

async function createAdminUsers() {
  console.log('🔧 Creating Admin Users for Development...');
  console.log('=' .repeat(50));

  let successCount = 0;
  let errorCount = 0;

  for (const adminUser of ADMIN_USERS) {
    try {
      console.log(`\n👤 Creating user: ${adminUser.email}`);

      // Create user in Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: adminUser.email,
        password: adminUser.password,
        email_confirm: true, // Skip email confirmation for dev
        user_metadata: {
          name: adminUser.name,
          role: adminUser.role,
        }
      });

      if (authError) {
        console.log(`❌ Auth creation failed: ${authError.message}`);
        errorCount++;
        continue;
      }

      if (!authData.user) {
        console.log(`❌ User creation failed: No user returned`);
        errorCount++;
        continue;
      }

      console.log(`✅ Auth user created: ${authData.user.id}`);

      // Create user profile in our database
      const { data: profileData, error: profileError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          email: adminUser.email,
          name: adminUser.name,
          role: adminUser.role,
          is_verified: true,
          language: 'AR',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (profileError) {
        console.log(`❌ Profile creation failed: ${profileError.message}`);
        // Try to clean up auth user
        try {
          await supabase.auth.admin.deleteUser(authData.user.id);
        } catch (cleanupError) {
          console.log(`⚠️  Failed to cleanup auth user: ${cleanupError.message}`);
        }
        errorCount++;
        continue;
      }

      console.log(`✅ Profile created successfully`);
      console.log(`   User ID: ${profileData.id}`);
      console.log(`   Role: ${profileData.role}`);
      successCount++;

    } catch (error) {
      console.log(`❌ Unexpected error: ${error.message}`);
      errorCount++;
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log('📋 ADMIN USER CREATION SUMMARY');
  console.log('='.repeat(50));
  console.log(`✅ Successfully created: ${successCount} users`);
  console.log(`❌ Failed to create: ${errorCount} users`);

  if (successCount > 0) {
    console.log('\n🎉 Admin users created successfully!');
    console.log('\n📋 Login Credentials:');
    ADMIN_USERS.forEach(user => {
      console.log(`  ${user.role}: ${user.email} / ${user.password}`);
    });
    console.log('\n🔗 Access admin panel at: http://localhost:3000/admin/login');
  }

  if (errorCount > 0) {
    console.log('\n⚠️  Some users failed to create. Check the logs above.');
    console.log('💡 This might be because users already exist or there are database issues.');
  }

  return successCount > 0;
}

// Run the script
if (require.main === module) {
  createAdminUsers()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { createAdminUsers };