const { createClient } = require('@supabase/supabase-js');

const NEXT_PUBLIC_SUPABASE_URL = "https://aufuafugpkkafayhtxzf.supabase.co";
const NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF1ZnVhZnVncGtrYWZheWh0eHpmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUwOTcxMTEsImV4cCI6MjA3MDY3MzExMX0.8-ohIoZ2MkHjUcI26d3HZcLgdZFEaU9dpazLnj2xU40";

console.log("Testing Supabase connection...");
console.log("URL:", NEXT_PUBLIC_SUPABASE_URL);
console.log("Key (first 50 chars):", NEXT_PUBLIC_SUPABASE_ANON_KEY?.substring(0, 50) + "...");

try {
  const supabase = createClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY);
  console.log("Supabase client created successfully");
  
  // Try to get the session
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      console.error("Error getting session:", error);
    } else {
      console.log("Session check successful:", data?.session ? "Has session" : "No session");
    }
  }).catch(err => {
    console.error("Session check failed:", err);
  });
} catch (error) {
  console.error("Failed to create Supabase client:", error);
}