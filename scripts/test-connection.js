const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log('Testing Supabase connection...');
console.log('URL:', supabaseUrl);
console.log('Key:', supabaseKey ? `${supabaseKey.substring(0, 20)}...` : 'Missing');

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
  try {
    console.log('\n🔍 Testing basic connection...');
    const { data, error } = await supabase.from('users').select('*').limit(1);
    
    if (error) {
      if (error.message.includes('relation "users" does not exist')) {
        console.log('✅ Connection successful! Database is empty (tables need to be created).');
        console.log('Error:', error.message);
      } else {
        console.log('❌ Connection failed:', error.message);
      }
    } else {
      console.log('✅ Connection successful! Found data:', data);
    }
  } catch (error) {
    console.log('❌ Connection error:', error.message);
  }

  // Test SQL query directly
  try {
    console.log('\n🔍 Testing direct SQL query...');
    const { data, error } = await supabase.rpc('version');
    
    if (error) {
      console.log('Direct SQL error:', error.message);
    } else {
      console.log('✅ Direct SQL successful!');
    }
  } catch (error) {
    console.log('❌ Direct SQL error:', error.message);
  }
}

testConnection();