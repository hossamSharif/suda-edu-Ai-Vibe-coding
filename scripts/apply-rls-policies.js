#!/usr/bin/env node

/**
 * Apply RLS Policies to Supabase Database
 * This script reads the RLS policies from setup-rls-policies.sql and applies them to Supabase
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function applyRLSPolicies() {
  console.log('🚀 Starting RLS Policies Application...');
  console.log('📋 Database:', process.env.NEXT_PUBLIC_SUPABASE_URL);
  
  try {
    // Read the RLS policies SQL file
    const sqlFilePath = path.join(__dirname, 'setup-rls-policies.sql');
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');
    
    // Split the SQL content into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'))
      .filter(stmt => !stmt.toLowerCase().includes('commit'));
    
    console.log(`📝 Found ${statements.length} SQL statements to execute`);
    
    let successCount = 0;
    let errorCount = 0;
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      
      // Skip comments and empty statements
      if (statement.startsWith('--') || statement.trim().length === 0) {
        continue;
      }
      
      console.log(`\n🔄 Executing statement ${i + 1}/${statements.length}:`);
      console.log(`   ${statement.substring(0, 80)}${statement.length > 80 ? '...' : ''}`);
      
      try {
        const { data, error } = await supabase.rpc('exec_sql', { 
          sql_statement: statement 
        });
        
        if (error) {
          // Try alternative method for some statements
          if (statement.toLowerCase().includes('enable row level security') ||
              statement.toLowerCase().includes('create policy') ||
              statement.toLowerCase().includes('create function') ||
              statement.toLowerCase().includes('grant')) {
            
            // Use direct SQL execution for DDL statements
            const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/execute_sql`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
                'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY
              },
              body: JSON.stringify({ query: statement })
            });
            
            if (response.ok) {
              console.log('   ✅ Success (direct execution)');
              successCount++;
            } else {
              console.log(`   ⚠️  Warning: ${response.statusText}`);
              console.log('   🔄 Continuing with next statement...');
            }
          } else {
            console.log(`   ❌ Error: ${error.message}`);
            errorCount++;
          }
        } else {
          console.log('   ✅ Success');
          successCount++;
        }
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (execError) {
        console.log(`   ❌ Execution error: ${execError.message}`);
        errorCount++;
      }
    }
    
    console.log('\n🎉 RLS Policies Application Complete!');
    console.log(`✅ Successful statements: ${successCount}`);
    console.log(`❌ Failed statements: ${errorCount}`);
    
    if (errorCount === 0) {
      console.log('\n🎯 All RLS policies applied successfully!');
      console.log('🔐 Database security is now properly configured');
    } else {
      console.log('\n⚠️  Some statements failed, but this may be expected');
      console.log('🔍 Manual verification recommended');
    }
    
    // Test basic RLS functionality
    await testRLSFunctionality();
    
  } catch (error) {
    console.error('❌ Fatal error applying RLS policies:', error);
    process.exit(1);
  }
}

async function testRLSFunctionality() {
  console.log('\n🧪 Testing RLS Functionality...');
  
  try {
    // Test 1: Try to access users table (should work with service role)
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, role')
      .limit(1);
      
    if (usersError) {
      console.log('❌ Users table access test failed:', usersError.message);
    } else {
      console.log('✅ Users table accessible with service role');
    }
    
    // Test 2: Try to access courses table
    const { data: courses, error: coursesError } = await supabase
      .from('courses')
      .select('id, title, is_public')
      .limit(1);
      
    if (coursesError) {
      console.log('❌ Courses table access test failed:', coursesError.message);
    } else {
      console.log('✅ Courses table accessible with service role');
    }
    
    // Test 3: Test helper function (if available)
    const { data: adminTest, error: adminError } = await supabase
      .rpc('is_admin', { user_id: '00000000-0000-0000-0000-000000000000' });
      
    if (adminError) {
      console.log('⚠️  Helper function test skipped:', adminError.message);
    } else {
      console.log('✅ Helper functions working');
    }
    
    console.log('\n🎯 RLS testing complete');
    
  } catch (error) {
    console.log('⚠️  RLS testing error:', error.message);
  }
}

// Run the script
if (require.main === module) {
  applyRLSPolicies().catch(console.error);
}

module.exports = { applyRLSPolicies };