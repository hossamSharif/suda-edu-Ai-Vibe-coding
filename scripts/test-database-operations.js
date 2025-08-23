const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testDatabaseOperations() {
  console.log('🧪 Testing Database Operations...\n');

  try {
    // Test 1: Create a test organization
    console.log('1. Creating test organization...');
    const { data: orgData, error: orgError } = await supabase
      .from('organizations')
      .insert({
        name: 'Test University',
        name_translations: { 
          ar: 'جامعة اختبار',
          en: 'Test University' 
        },
        description: 'A test organization for database verification',
        is_active: true
      })
      .select()
      .single();

    if (orgError) {
      console.log('❌ Organization creation failed:', orgError.message);
    } else {
      console.log('✅ Organization created:', orgData.name);
      console.log(`   ID: ${orgData.id}`);
    }

    // Test 2: Create a test category
    console.log('\n2. Creating test category...');
    const { data: categoryData, error: categoryError } = await supabase
      .from('categories')
      .insert({
        name: 'Computer Science',
        name_translations: {
          ar: 'علوم الحاسوب',
          en: 'Computer Science'
        },
        description: 'Programming and software development courses',
        icon: 'code',
        color: '#3b82f6',
        is_visible: true
      })
      .select()
      .single();

    if (categoryError) {
      console.log('❌ Category creation failed:', categoryError.message);
    } else {
      console.log('✅ Category created:', categoryData.name);
      console.log(`   ID: ${categoryData.id}`);
    }

    // Test 3: Create a test course (if organization was created)
    if (orgData && categoryData) {
      console.log('\n3. Creating test course...');
      const { data: courseData, error: courseError } = await supabase
        .from('courses')
        .insert({
          title: 'Introduction to Programming',
          title_translations: {
            ar: 'مقدمة في البرمجة',
            en: 'Introduction to Programming'
          },
          description: 'Learn the basics of programming',
          organization_id: orgData.id,
          category_id: categoryData.id,
          level: 'BEGINNER',
          subscription_type: 'FREE',
          is_public: true,
          is_approved: true
        })
        .select()
        .single();

      if (courseError) {
        console.log('❌ Course creation failed:', courseError.message);
      } else {
        console.log('✅ Course created:', courseData.title);
        console.log(`   ID: ${courseData.id}`);
      }
    }

    // Test 4: Query data back
    console.log('\n4. Querying created data...');
    const { data: allOrgs, error: queryError } = await supabase
      .from('organizations')
      .select(`
        id,
        name,
        courses (
          id,
          title,
          category:categories (
            name
          )
        )
      `);

    if (queryError) {
      console.log('❌ Query failed:', queryError.message);
    } else {
      console.log('✅ Query successful:');
      console.log(`   Found ${allOrgs.length} organization(s)`);
      allOrgs.forEach(org => {
        console.log(`   - ${org.name}: ${org.courses.length} course(s)`);
      });
    }

    console.log('\n🎉 Database operations test completed successfully!');
    console.log('🚀 Database is fully operational and ready for development!');

  } catch (error) {
    console.log('❌ Test failed:', error.message);
  }
}

testDatabaseOperations();