const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log('Setting up Supabase database...');
console.log('URL:', supabaseUrl);
console.log('Key:', supabaseKey ? `${supabaseKey.substring(0, 20)}...` : 'Missing');

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupDatabase() {
  try {
    // Read the SQL file
    const sqlFile = path.join(__dirname, 'create-tables.sql');
    const sqlContent = fs.readFileSync(sqlFile, 'utf8');
    
    console.log('\n📄 Reading SQL script...');
    console.log(`SQL script size: ${sqlContent.length} characters`);
    
    // Split SQL into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`\n🔧 Found ${statements.length} SQL statements to execute`);
    
    let successCount = 0;
    let errorCount = 0;
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      
      // Skip empty statements and comments
      if (!statement || statement.startsWith('--')) continue;
      
      try {
        console.log(`\n⚡ Executing statement ${i + 1}/${statements.length}:`);
        console.log(`${statement.substring(0, 80)}${statement.length > 80 ? '...' : ''}`);
        
        const { data, error } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (error) {
          // Check if error is about existing objects (which is okay)
          if (error.message.includes('already exists') || error.message.includes('does not exist')) {
            console.log(`⚠️  ${error.message} (continuing...)`);
          } else {
            console.log(`❌ Error: ${error.message}`);
            errorCount++;
          }
        } else {
          console.log('✅ Success');
          successCount++;
        }
      } catch (err) {
        console.log(`❌ Exception: ${err.message}`);
        errorCount++;
      }
      
      // Small delay to avoid overwhelming the database
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    console.log(`\n📊 Database setup complete!`);
    console.log(`✅ Successful statements: ${successCount}`);
    console.log(`❌ Failed statements: ${errorCount}`);
    
    // Test the setup
    console.log('\n🧪 Testing database setup...');
    await testTables();
    
  } catch (error) {
    console.log('❌ Setup failed:', error.message);
  }
}

async function testTables() {
  const tables = [
    'users', 'organizations', 'categories', 'courses', 
    'modules', 'lessons', 'examinations', 'questions',
    'subscriptions', 'examination_submissions', 'answers',
    'certificates', 'reviews'
  ];
  
  for (const table of tables) {
    try {
      const { data, error } = await supabase.from(table).select('*').limit(1);
      
      if (error) {
        console.log(`❌ Table ${table}: ${error.message}`);
      } else {
        console.log(`✅ Table ${table}: Ready (${data ? data.length : 0} rows)`);
      }
    } catch (err) {
      console.log(`❌ Table ${table}: ${err.message}`);
    }
  }
}

// Execute the RPC function if it doesn't exist
async function createExecSqlFunction() {
  console.log('\n🔧 Creating exec_sql function...');
  
  const createFunctionSQL = `
    CREATE OR REPLACE FUNCTION exec_sql(sql text)
    RETURNS text
    LANGUAGE plpgsql
    AS $$
    BEGIN
      EXECUTE sql;
      RETURN 'OK';
    EXCEPTION
      WHEN OTHERS THEN
        RETURN SQLERRM;
    END;
    $$;
  `;
  
  try {
    const { data, error } = await supabase.rpc('exec_sql', { sql: createFunctionSQL });
    if (error) {
      console.log('Function creation error:', error.message);
    } else {
      console.log('✅ exec_sql function created');
    }
  } catch (err) {
    console.log('Will try to create function manually...');
  }
}

// Run setup
createExecSqlFunction().then(() => {
  setupDatabase();
});