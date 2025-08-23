/**
 * Test script for Row Level Security (RLS) policies
 * This script tests various scenarios to ensure RLS policies work correctly
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

// Create clients
const supabaseService = createClient(supabaseUrl, supabaseServiceKey);
const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey);

async function testRLSPolicies() {
  console.log('🧪 Testing Row Level Security (RLS) Policies\n');

  try {
    // Test 1: Anonymous access to public courses
    console.log('1️⃣ Testing anonymous access to public courses...');
    const { data: publicCourses, error: publicCoursesError } = await supabaseAnon
      .from('courses')
      .select('*')
      .eq('is_public', true)
      .eq('is_approved', true);

    if (publicCoursesError) {
      console.log('   ❌ Error accessing public courses:', publicCoursesError.message);
    } else {
      console.log(`   ✅ Successfully accessed ${publicCourses.length} public courses`);
    }

    // Test 2: Anonymous access to private data (should fail)
    console.log('\n2️⃣ Testing anonymous access to private data...');
    const { data: privateData, error: privateError } = await supabaseAnon
      .from('examination_submissions')
      .select('*');

    if (privateError) {
      console.log('   ✅ Correctly blocked private data access:', privateError.message);
    } else {
      console.log('   ❌ Should not have access to private data');
    }

    // Test 3: Create a test user with service role
    console.log('\n3️⃣ Creating test user for RLS testing...');
    const testEmail = 'test-rls@example.com';
    const testUserId = 'test-user-id-123';

    // Clean up any existing test user
    await supabaseService
      .from('users')
      .delete()
      .eq('email', testEmail);

    // Create test user
    const { data: newUser, error: userError } = await supabaseService
      .from('users')
      .insert({
        id: testUserId,
        email: testEmail,
        name: 'Test User',
        role: 'USER',
        language: 'AR',
        is_rtl: true,
        is_verified: true
      })
      .select()
      .single();

    if (userError) {
      console.log('   ❌ Error creating test user:', userError.message);
    } else {
      console.log('   ✅ Test user created successfully');
    }

    // Test 4: Test admin role functionality
    console.log('\n4️⃣ Creating admin user for admin testing...');
    const adminEmail = 'admin-rls@example.com';
    const adminUserId = 'admin-user-id-123';

    // Clean up any existing admin user
    await supabaseService
      .from('users')
      .delete()
      .eq('email', adminEmail);

    // Create admin user
    const { data: adminUser, error: adminError } = await supabaseService
      .from('users')
      .insert({
        id: adminUserId,
        email: adminEmail,
        name: 'Admin User',
        role: 'ADMIN',
        language: 'AR',
        is_rtl: true,
        is_verified: true
      })
      .select()
      .single();

    if (adminError) {
      console.log('   ❌ Error creating admin user:', adminError.message);
    } else {
      console.log('   ✅ Admin user created successfully');
    }

    // Test 5: Test helper functions
    console.log('\n5️⃣ Testing helper functions...');
    
    // Test is_admin function
    const { data: adminCheckData, error: adminCheckError } = await supabaseService
      .rpc('is_admin', { user_id: adminUserId });

    if (adminCheckError) {
      console.log('   ❌ Error checking admin function:', adminCheckError.message);
    } else {
      console.log(`   ✅ Admin check function works: ${adminCheckData}`);
    }

    // Test 6: Test subscription-based access
    console.log('\n6️⃣ Testing subscription-based access...');
    
    // Create a test organization first
    const { data: org, error: orgError } = await supabaseService
      .from('organizations')
      .insert({
        name: 'Test Organization',
        name_translations: { ar: 'منظمة اختبار', en: 'Test Organization' },
        is_active: true
      })
      .select()
      .single();

    if (orgError) {
      console.log('   ❌ Error creating test organization:', orgError.message);
    } else {
      console.log('   ✅ Test organization created');

      // Create a test course
      const { data: course, error: courseError } = await supabaseService
        .from('courses')
        .insert({
          title: 'Test Course',
          title_translations: { ar: 'دورة اختبار', en: 'Test Course' },
          description: 'A test course for RLS testing',
          description_translations: { ar: 'دورة اختبار لاختبار RLS', en: 'A test course for RLS testing' },
          organization_id: org.id,
          subscription_type: 'FREE',
          is_public: true,
          is_approved: true,
          enrollment_count: 0,
          review_count: 0
        })
        .select()
        .single();

      if (courseError) {
        console.log('   ❌ Error creating test course:', courseError.message);
      } else {
        console.log('   ✅ Test course created');

        // Create a subscription
        const { data: subscription, error: subError } = await supabaseService
          .from('subscriptions')
          .insert({
            user_id: testUserId,
            course_id: course.id,
            subscription_type: 'FREE',
            payment_method: 'FREE',
            payment_status: 'COMPLETED',
            status: 'ACTIVE'
          })
          .select()
          .single();

        if (subError) {
          console.log('   ❌ Error creating subscription:', subError.message);
        } else {
          console.log('   ✅ Test subscription created');
          
          // Test has_active_subscription function
          const { data: subCheckData, error: subCheckError } = await supabaseService
            .rpc('has_active_subscription', { 
              user_id: testUserId, 
              course_id: course.id 
            });

          if (subCheckError) {
            console.log('   ❌ Error checking subscription function:', subCheckError.message);
          } else {
            console.log(`   ✅ Subscription check function works: ${subCheckData}`);
          }
        }
      }
    }

    // Test 7: Test public categories access
    console.log('\n7️⃣ Testing public categories access...');
    const { data: categories, error: categoriesError } = await supabaseAnon
      .from('categories')
      .select('*')
      .eq('is_visible', true);

    if (categoriesError) {
      console.log('   ❌ Error accessing public categories:', categoriesError.message);
    } else {
      console.log(`   ✅ Successfully accessed ${categories.length} visible categories`);
    }

    // Cleanup
    console.log('\n🧹 Cleaning up test data...');
    await supabaseService.from('subscriptions').delete().eq('user_id', testUserId);
    await supabaseService.from('courses').delete().like('title', 'Test%');
    await supabaseService.from('organizations').delete().like('name', 'Test%');
    await supabaseService.from('users').delete().in('email', [testEmail, adminEmail]);
    console.log('   ✅ Cleanup completed');

    console.log('\n✨ RLS Policy testing completed successfully!');

  } catch (error) {
    console.error('❌ RLS testing failed:', error);
    process.exit(1);
  }
}

// Run the test
testRLSPolicies().catch(console.error);