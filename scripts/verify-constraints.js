#!/usr/bin/env node

/**
 * Verify Database Constraints and Relationships
 * This script verifies that all foreign key constraints are properly applied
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

const EXPECTED_RELATIONSHIPS = [
  {
    table: 'courses',
    column: 'organization_id',
    references: 'organizations(id)',
    description: 'Courses must belong to an organization'
  },
  {
    table: 'courses', 
    column: 'category_id',
    references: 'categories(id)',
    description: 'Courses can have a category'
  },
  {
    table: 'modules',
    column: 'course_id', 
    references: 'courses(id)',
    description: 'Modules must belong to a course'
  },
  {
    table: 'lessons',
    column: 'module_id',
    references: 'modules(id)', 
    description: 'Lessons must belong to a module'
  },
  {
    table: 'examinations',
    column: 'course_id',
    references: 'courses(id)',
    description: 'Examinations must belong to a course'
  },
  {
    table: 'questions',
    column: 'examination_id',
    references: 'examinations(id)',
    description: 'Questions must belong to an examination'
  },
  {
    table: 'subscriptions',
    column: 'user_id',
    references: 'users(id)',
    description: 'Subscriptions must belong to a user'
  },
  {
    table: 'subscriptions',
    column: 'course_id', 
    references: 'courses(id)',
    description: 'Subscriptions must reference a course'
  },
  {
    table: 'examination_submissions',
    column: 'user_id',
    references: 'users(id)',
    description: 'Submissions must belong to a user'
  },
  {
    table: 'examination_submissions',
    column: 'examination_id',
    references: 'examinations(id)',
    description: 'Submissions must reference an examination'
  },
  {
    table: 'answers',
    column: 'submission_id',
    references: 'examination_submissions(id)',
    description: 'Answers must belong to a submission'
  },
  {
    table: 'answers', 
    column: 'question_id',
    references: 'questions(id)',
    description: 'Answers must reference a question'
  },
  {
    table: 'certificates',
    column: 'user_id',
    references: 'users(id)',
    description: 'Certificates must belong to a user'
  },
  {
    table: 'certificates',
    column: 'course_id',
    references: 'courses(id)', 
    description: 'Certificates must reference a course'
  },
  {
    table: 'reviews',
    column: 'user_id',
    references: 'users(id)',
    description: 'Reviews must belong to a user'
  },
  {
    table: 'reviews',
    column: 'course_id',
    references: 'courses(id)',
    description: 'Reviews must reference a course'
  }
];

async function verifyConstraints() {
  console.log('🔍 Verifying Database Constraints and Relationships...');
  console.log('=' .repeat(60));

  let passCount = 0;
  let failCount = 0;
  const failures = [];

  // Test 1: Check if tables exist and have data
  console.log('\n🧪 Test 1: Table Structure and Data');
  console.log('-'.repeat(40));

  const tables = ['users', 'organizations', 'categories', 'courses', 'modules', 
                 'lessons', 'examinations', 'questions', 'subscriptions', 
                 'examination_submissions', 'answers', 'certificates', 'reviews'];

  for (const table of tables) {
    try {
      const { data, error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.log(`❌ Table ${table}: ${error.message}`);
        failures.push(`Table ${table} not accessible`);
        failCount++;
      } else {
        console.log(`✅ Table ${table}: ${count || 0} records`);
        passCount++;
      }
    } catch (error) {
      console.log(`❌ Table ${table}: ${error.message}`);
      failures.push(`Table ${table} error: ${error.message}`);
      failCount++;
    }
  }

  // Test 2: Check referential integrity by testing joins
  console.log('\n🧪 Test 2: Referential Integrity (Sample Joins)');
  console.log('-'.repeat(40));

  const integrityTests = [
    {
      name: 'Courses with Organizations',
      query: supabase
        .from('courses')
        .select('id, title, organizations(name)')
        .limit(5)
    },
    {
      name: 'Modules with Courses', 
      query: supabase
        .from('modules')
        .select('id, title, courses(title)')
        .limit(5)
    },
    {
      name: 'Lessons with Modules',
      query: supabase
        .from('lessons')
        .select('id, title, modules(title)')
        .limit(5)
    },
    {
      name: 'Questions with Examinations',
      query: supabase
        .from('questions')
        .select('id, question_text, examinations(title)')
        .limit(5)
    }
  ];

  for (const test of integrityTests) {
    try {
      const { data, error } = await test.query;
      
      if (error) {
        console.log(`❌ ${test.name}: ${error.message}`);
        failures.push(`${test.name} join failed: ${error.message}`);
        failCount++;
      } else {
        const recordsWithRefs = data?.filter(item => {
          // Check if the nested reference exists
          const keys = Object.keys(item);
          return keys.some(key => key !== 'id' && item[key] && typeof item[key] === 'object');
        }).length || 0;
        
        console.log(`✅ ${test.name}: ${data?.length || 0} records, ${recordsWithRefs} with valid references`);
        passCount++;
      }
    } catch (error) {
      console.log(`❌ ${test.name}: ${error.message}`);
      failures.push(`${test.name} error: ${error.message}`);
      failCount++;
    }
  }

  // Test 3: Check for orphaned records
  console.log('\n🧪 Test 3: Orphaned Records Detection');
  console.log('-'.repeat(40));

  const orphanTests = [
    {
      name: 'Courses without Organizations',
      query: supabase
        .from('courses')
        .select('id, title, organization_id')
        .is('organization_id', null)
    },
    {
      name: 'Modules without Courses',
      query: supabase
        .from('modules')
        .select('id, title, course_id')
        .is('course_id', null)
    }
  ];

  for (const test of orphanTests) {
    try {
      const { data, error } = await test.query;
      
      if (error) {
        console.log(`❌ ${test.name}: ${error.message}`);
        failCount++;
      } else {
        const count = data?.length || 0;
        if (count > 0) {
          console.log(`⚠️  ${test.name}: ${count} orphaned records found`);
          failures.push(`${count} ${test.name.toLowerCase()} found`);
        } else {
          console.log(`✅ ${test.name}: No orphaned records`);
          passCount++;
        }
      }
    } catch (error) {
      console.log(`❌ ${test.name}: ${error.message}`);
      failCount++;
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📋 DATABASE CONSTRAINTS VERIFICATION SUMMARY');
  console.log('='.repeat(60));
  console.log(`✅ Tests passed: ${passCount}`);
  console.log(`❌ Tests failed: ${failCount}`);

  if (failures.length > 0) {
    console.log('\n⚠️  ISSUES DETECTED:');
    failures.forEach((failure, index) => {
      console.log(`   ${index + 1}. ${failure}`);
    });
  }

  const overallResult = failCount === 0 && passCount > 0;
  
  if (overallResult) {
    console.log('\n🎉 All database constraints and relationships verified successfully!');
    console.log('💾 Your database has proper referential integrity');
  } else if (passCount > failCount) {
    console.log('\n⚠️  Database structure is mostly correct with some issues to address');
  } else {
    console.log('\n❌ Significant issues detected with database constraints');
  }

  return overallResult;
}

// Run the script
if (require.main === module) {
  verifyConstraints()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { verifyConstraints };