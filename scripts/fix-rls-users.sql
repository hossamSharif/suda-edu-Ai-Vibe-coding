-- Fix RLS Policies for Users Table
-- Run this in Supabase SQL Editor

-- First, disable RLS temporarily to ensure we can test
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- Test query to ensure table works
SELECT COUNT(*) as user_count FROM users;

-- Re-enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Drop any existing policies to start fresh
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all profiles" ON users;
DROP POLICY IF EXISTS "Allow user registration" ON users;

-- Create simple policies that allow users to access their own data
CREATE POLICY "users_select_own" ON users
  FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "users_update_own" ON users
  FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "users_insert_own" ON users
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Create admin policy for full access
CREATE POLICY "admin_full_access" ON users
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() 
      AND role IN ('ADMIN', 'ORGANIZATION_ADMIN')
    )
  );

-- Test the policies by checking current user
SELECT 
  auth.uid() as current_user_id,
  (SELECT COUNT(*) FROM users WHERE id = auth.uid()) as can_see_own_profile;

-- Show all policies for users table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'users';