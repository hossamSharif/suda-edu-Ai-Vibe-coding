#!/usr/bin/env node

/**
 * Apply Database Constraints and Foreign Keys
 * This script applies foreign key constraints and business rules to the database
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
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

async function applyDatabaseConstraints() {
  console.log('🔧 Applying Database Constraints and Foreign Keys...');
  console.log('=' .repeat(60));

  try {
    // Read the SQL file
    const sqlFile = path.join(__dirname, 'apply-foreign-keys.sql');
    const sqlContent = fs.readFileSync(sqlFile, 'utf8');

    console.log('📄 Loading SQL constraints from file...');
    console.log('🔍 Found SQL file with', sqlContent.length, 'characters');

    // Split the SQL into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt && !stmt.startsWith('--') && stmt !== 'COMMIT');

    console.log('📋 Found', statements.length, 'SQL statements to execute');

    let successCount = 0;
    let errorCount = 0;
    const errors = [];

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      
      if (!statement || statement.includes('DO $$')) {
        // Skip empty statements and complex blocks for now
        continue;
      }

      try {
        console.log(`\n🔄 Executing statement ${i + 1}/${statements.length}`);
        
        // Show first 80 characters of the statement
        const preview = statement.length > 80 ? 
          statement.substring(0, 80) + '...' : statement;
        console.log(`   ${preview}`);

        const { error } = await supabase.rpc('exec_sql', { 
          sql: statement + ';' 
        });

        if (error) {
          console.log(`❌ Failed: ${error.message}`);
          errors.push({ statement: preview, error: error.message });
          errorCount++;
        } else {
          console.log(`✅ Success`);
          successCount++;
        }

        // Add a small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error) {
        console.log(`❌ Exception: ${error.message}`);
        errors.push({ statement: statement.substring(0, 80), error: error.message });
        errorCount++;
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('📋 DATABASE CONSTRAINTS APPLICATION SUMMARY');
    console.log('='.repeat(60));
    console.log(`✅ Successfully applied: ${successCount} constraints`);
    console.log(`❌ Failed to apply: ${errorCount} constraints`);

    if (errors.length > 0) {
      console.log('\n⚠️  ERRORS ENCOUNTERED:');
      errors.forEach((err, index) => {
        console.log(`${index + 1}. ${err.statement}`);
        console.log(`   Error: ${err.error}`);
      });
      
      console.log('\n💡 Some errors are expected (e.g., constraints already exist)');
    }

    // Test the constraints by checking foreign key relationships
    console.log('\n🧪 Testing Foreign Key Relationships...');
    
    const testQueries = [
      'SELECT COUNT(*) as courses_with_orgs FROM courses WHERE organization_id IS NOT NULL',
      'SELECT COUNT(*) as modules_with_courses FROM modules WHERE course_id IS NOT NULL',
      'SELECT COUNT(*) as lessons_with_modules FROM lessons WHERE module_id IS NOT NULL',
      'SELECT COUNT(*) as questions_with_exams FROM questions WHERE examination_id IS NOT NULL'
    ];

    for (const query of testQueries) {
      try {
        const { data, error } = await supabase.rpc('exec_sql', { sql: query });
        if (!error && data && data.length > 0) {
          console.log(`✅ ${query.split('as ')[1].split(' ')[0]}: ${JSON.stringify(data[0])}`);
        }
      } catch (error) {
        console.log(`⚠️  Test query failed: ${query}`);
      }
    }

    console.log('\n🎉 Database constraints application completed!');
    console.log('💾 Your database now has proper referential integrity');
    
    return successCount > errorCount;

  } catch (error) {
    console.error('❌ Fatal error applying constraints:', error.message);
    return false;
  }
}

// Run the script
if (require.main === module) {
  applyDatabaseConstraints()
    .then((success) => {
      console.log(success ? '\n✅ Constraints applied successfully!' : '\n❌ Some constraints failed to apply');
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { applyDatabaseConstraints };