const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSupabaseReady() {
  console.log('🧪 Testing Supabase readiness...\n');
  
  // Test 1: Basic connection
  console.log('1. Testing basic connection...');
  try {
    const { data, error } = await supabase.from('users').select('count').limit(1);
    
    if (error && error.message.includes('relation "users" does not exist')) {
      console.log('❌ Tables not created yet. Please create tables manually in Supabase.');
      console.log('📋 Instructions: See scripts/manual-setup-instructions.md');
      console.log('🔗 Supabase Dashboard: https://app.supabase.com/project/aufuafugpkkafayhtxzf\n');
      return false;
    } else if (error) {
      console.log('❌ Connection error:', error.message);
      return false;
    } else {
      console.log('✅ Connection successful and tables exist!\n');
    }
  } catch (err) {
    console.log('❌ Connection failed:', err.message);
    return false;
  }
  
  // Test 2: Test basic table operations
  const tables = ['users', 'organizations', 'categories', 'courses'];
  
  console.log('2. Testing table access...');
  for (const table of tables) {
    try {
      const { data, error } = await supabase.from(table).select('*').limit(1);
      if (error) {
        console.log(`❌ ${table}: ${error.message}`);
      } else {
        console.log(`✅ ${table}: Ready (${data ? data.length : 0} rows)`);
      }
    } catch (err) {
      console.log(`❌ ${table}: ${err.message}`);
    }
  }
  
  console.log('\n3. Environment check...');
  console.log(`✅ Supabase URL: ${supabaseUrl}`);
  console.log(`✅ Anon Key: ${supabaseKey.substring(0, 20)}...`);
  console.log(`✅ Service Key: ${process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Present' : 'Missing'}`);
  
  console.log('\n🎉 Supabase is ready for development!');
  console.log('📝 Next: Begin tRPC API integration (T044)');
  return true;
}

testSupabaseReady();