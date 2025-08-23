import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Test environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    console.log('Environment check:');
    console.log('SUPABASE_URL exists:', !!supabaseUrl);
    console.log('SUPABASE_ANON_KEY exists:', !!supabaseKey);
    console.log('SERVICE_ROLE_KEY exists:', !!serviceRoleKey);
    console.log('SUPABASE_URL value:', supabaseUrl);

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({
        success: false,
        error: 'Missing Supabase environment variables',
        details: {
          hasUrl: !!supabaseUrl,
          hasAnonKey: !!supabaseKey,
          hasServiceKey: !!serviceRoleKey,
        }
      }, { status: 500 });
    }

    // Test connection with anon key
    const supabaseAnon = createClient(supabaseUrl, supabaseKey);
    
    const { data, error: anonError } = await supabaseAnon
      .from('users')
      .select('count')
      .limit(1);

    if (anonError) {
      console.error('Anon key test error:', anonError);
    }

    // Test connection with service role key
    let serviceRoleTest = null;
    if (serviceRoleKey) {
      const supabaseService = createClient(supabaseUrl, serviceRoleKey);
      const { data: serviceData, error: serviceError } = await supabaseService
        .from('users')
        .select('count')
        .limit(1);
      
      serviceRoleTest = {
        success: !serviceError,
        error: serviceError?.message,
        data: serviceData
      };

      if (serviceError) {
        console.error('Service role test error:', serviceError);
      }
    }

    return NextResponse.json({
      success: true,
      environment: {
        hasUrl: !!supabaseUrl,
        hasAnonKey: !!supabaseKey,
        hasServiceKey: !!serviceRoleKey,
        url: supabaseUrl
      },
      anonKeyTest: {
        success: !anonError,
        error: anonError?.message,
        data: data
      },
      serviceRoleTest
    });

  } catch (error) {
    console.error('Supabase test error:', error);
    return NextResponse.json({
      success: false,
      error: 'Test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}