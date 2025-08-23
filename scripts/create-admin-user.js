#!/usr/bin/env node

/**
 * Create Admin Users Script
 * This script creates test admin users for development and testing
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
    email: 'admin@sudaedu.com',
    password: 'admin123456',
    name: 'مدير النظام الرئيسي',
    role: 'ADMIN',
    language: 'AR',
    is_verified: true
  },
  {
    email: 'org-admin@sudaedu.com', 
    password: 'orgadmin123',
    name: 'مدير المؤسسة',
    role: 'ORGANIZATION_ADMIN',
    language: 'AR',
    is_verified: true
  }
];

async function createAdminUsers() {
  console.log('👤 Creating Admin Users...');
  console.log('=' .repeat(40));

  let totalSuccess = 0;
  let totalErrors = 0;

  for (const adminUser of ADMIN_USERS) {
    try {
      console.log(`\n🔹 Creating ${adminUser.role} user: ${adminUser.email}`);

      // 1. Create user in Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: adminUser.email,
        password: adminUser.password,
        email_confirm: true, // Auto-confirm email
        user_metadata: {
          name: adminUser.name,
          language: adminUser.language
        }
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          console.log(`⚠️  User ${adminUser.email} already exists in Auth`);
          
          // Try to find existing user and update profile
          const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
          if (!listError) {
            const existingUser = users.find(u => u.email === adminUser.email);
            if (existingUser) {
              // Try to update or create user profile
              const { data: existingProfile, error: checkError } = await supabase
                .from('users')
                .select('*')
                .eq('id', existingUser.id)
                .single();

              if (checkError && checkError.code === 'PGRST116') {
                // User doesn't exist in profiles, create it
                const { error: insertError } = await supabase
                  .from('users')
                  .insert({
                    id: existingUser.id,
                    email: adminUser.email,
                    name: adminUser.name,
                    role: adminUser.role,
                    language: adminUser.language,
                    is_verified: adminUser.is_verified,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                  });

                if (insertError) {
                  console.log(`❌ Failed to create user profile: ${insertError.message}`);
                  totalErrors++;
                } else {
                  console.log(`✅ Created user profile for ${adminUser.email}`);
                  totalSuccess++;
                }
              } else if (!checkError) {
                // Update existing profile
                const { error: updateError } = await supabase
                  .from('users')
                  .update({
                    role: adminUser.role,
                    name: adminUser.name,
                    is_verified: adminUser.is_verified,
                    updated_at: new Date().toISOString()
                  })
                  .eq('id', existingUser.id);

                if (updateError) {
                  console.log(`❌ Failed to update user profile: ${updateError.message}`);
                  totalErrors++;
                } else {
                  console.log(`✅ Updated user profile for ${adminUser.email}`);
                  totalSuccess++;
                }
              }
            }
          }
        } else {
          console.log(`❌ Auth creation failed: ${authError.message}`);
          totalErrors++;
        }
        continue;
      }

      if (!authData.user) {
        console.log(`❌ Failed to create auth user for ${adminUser.email}`);
        totalErrors++;
        continue;
      }

      console.log(`✅ Created auth user: ${authData.user.id}`);

      // 2. Create user profile in database
      const { data: profileData, error: profileError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          email: adminUser.email,
          name: adminUser.name,
          role: adminUser.role,
          language: adminUser.language,
          is_verified: adminUser.is_verified,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (profileError) {
        console.log(`❌ Failed to create user profile: ${profileError.message}`);
        // Clean up auth user
        await supabase.auth.admin.deleteUser(authData.user.id);
        totalErrors++;
      } else {
        console.log(`✅ Created user profile: ${profileData.name} (${profileData.role})`);
        console.log(`   📧 Email: ${profileData.email}`);
        console.log(`   🔑 Password: ${adminUser.password}`);
        totalSuccess++;
      }

    } catch (error) {
      console.log(`❌ Error creating admin user ${adminUser.email}: ${error.message}`);
      totalErrors++;
    }
  }

  // Summary
  console.log('\n' + '='.repeat(40));
  console.log('👤 ADMIN USER CREATION SUMMARY');
  console.log('='.repeat(40));
  console.log(`✅ Successfully created: ${totalSuccess} users`);
  console.log(`❌ Failed to create: ${totalErrors} users`);

  if (totalSuccess > 0) {
    console.log('\n🎉 Admin users created successfully!');
    console.log('🔐 You can now log into the admin dashboard:');
    console.log('   👨‍💼 Admin: admin@sudaedu.com / admin123456');
    console.log('   🏢 Org Admin: org-admin@sudaedu.com / orgadmin123');
    console.log('\n🌐 Admin Dashboard: http://localhost:3000/admin/login');
  }

  return totalSuccess > 0;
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