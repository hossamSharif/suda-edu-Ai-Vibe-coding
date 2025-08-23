# 🔐 RLS Policies Application Guide

## Task T041: Configure Row Level Security (RLS) Policies

This guide will help you apply the comprehensive RLS policies to secure your Supabase database.

## 🎯 Objective

Configure Row Level Security policies for all 13 database tables to ensure:
- **Public access** to approved courses and categories
- **User-specific access** to subscriptions and submissions  
- **Admin-only access** to management functions
- **Subscription-based access** to course content

## 📋 Prerequisites

- ✅ Supabase project created and configured
- ✅ Database tables created (13 tables)
- ✅ Environment variables configured
- ✅ RLS policies SQL file prepared

## 🚀 Application Methods

### Method 1: Supabase SQL Editor (Recommended)

1. **Open Supabase Dashboard**
   ```
   https://app.supabase.com/project/aufuafugpkkafayhtxzf
   ```

2. **Navigate to SQL Editor**
   - Click "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Apply RLS Policies**
   - Copy the entire content from `scripts/setup-rls-policies.sql`
   - Paste into the SQL Editor
   - Click "Run" button

4. **Verify Success**
   - Check for "Success" message
   - No error messages should appear
   - All policies should be created

### Method 2: pgAdmin or Database Client

1. **Connect to Supabase**
   ```
   Host: db.aufuafugpkkafayhtxzf.supabase.co
   Port: 5432
   Database: postgres
   Username: postgres
   Password: [Your Supabase Password]
   ```

2. **Execute SQL File**
   - Open `scripts/setup-rls-policies.sql`
   - Execute the entire script
   - Verify successful completion

### Method 3: Command Line (psql)

```bash
# Connect to Supabase
psql "postgresql://postgres:[PASSWORD]@db.aufuafugpkkafayhtxzf.supabase.co:5432/postgres"

# Execute the RLS policies file
\i scripts/setup-rls-policies.sql

# Verify policies were created
\dp users
\dp courses
\dp subscriptions
```

## 🧪 Verification Steps

### 1. Check RLS is Enabled

Run this query to verify RLS is enabled on all tables:

```sql
SELECT 
  schemaname,
  tablename,
  rowsecurity,
  CASE WHEN rowsecurity THEN '✅ Enabled' ELSE '❌ Disabled' END as rls_status
FROM pg_tables 
WHERE schemaname = 'public'
  AND tablename IN (
    'users', 'organizations', 'categories', 'courses', 
    'modules', 'lessons', 'examinations', 'questions',
    'subscriptions', 'examination_submissions', 'answers', 
    'certificates', 'reviews'
  )
ORDER BY tablename;
```

Expected result: All tables should show "✅ Enabled"

### 2. Check Policies Exist

```sql
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

Expected result: ~40+ policies across all tables

### 3. Test Helper Functions

```sql
-- Test admin function
SELECT is_admin('00000000-0000-0000-0000-000000000000');

-- Test subscription function  
SELECT has_active_subscription(
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-0000-0000-000000000000'
);
```

Expected result: Functions return boolean values

### 4. Test Access Control

```sql
-- Test public course access (should work)
SELECT id, title FROM courses WHERE is_public = true LIMIT 1;

-- Test private data access (should be restricted)
SELECT * FROM examination_submissions LIMIT 1;
```

## 🔍 Troubleshooting

### Issue: "Permission Denied"
```
HINT: No policy has been defined for this table
```

**Solution**: RLS policies not applied correctly
- Re-run the SQL script
- Check for syntax errors
- Verify you're using service_role key

### Issue: "Function does not exist"
```
ERROR: function is_admin(uuid) does not exist
```

**Solution**: Helper functions not created
- Ensure the complete SQL script was executed
- Check the functions section in the script

### Issue: Tables Not Accessible
```
ERROR: permission denied for table users
```

**Solution**: Grant statements not executed
- Run the GRANT statements at the end of the script
- Verify permissions with service role

## 📊 Policy Summary

After successful application, you'll have:

### **User Policies** (4 policies)
- `users_select_own`: Users view own profile
- `users_update_own`: Users update own profile  
- `users_select_admin`: Admins view all users
- `users_update_admin`: Admins update any user

### **Course Policies** (4 policies)
- `courses_select_public`: Public course access
- `courses_select_subscribed`: Subscribed course access
- `courses_select_admin`: Admin full access
- `courses_*_admin`: Admin management

### **Content Policies** (12 policies)
- Module access based on course subscription
- Lesson access with preview support
- Examination access for subscribed users
- Question access without answers

### **Security Policies** (20+ policies)
- Subscription management
- Submission tracking
- Answer protection
- Certificate verification
- Review moderation

## ✅ Success Criteria

**T041 is complete when:**

1. ✅ All 13 tables have RLS enabled
2. ✅ All ~40 policies are created and active
3. ✅ Helper functions are working
4. ✅ Public access works for guest users
5. ✅ Private data is properly protected
6. ✅ Admin access is unrestricted
7. ✅ Subscription-based access works

## 🎯 Next Steps

Once RLS is configured:

1. **Update development-tasks.md**
   - Mark T041 as completed ✅
   - Update progress counters

2. **Proceed to T044**
   - Setup tRPC with Next.js integration
   - Build type-safe API layer

3. **Test Integration**
   - Verify frontend can access data properly
   - Test authentication flows

## 🔐 Security Best Practices Applied

- ✅ **Principle of Least Privilege**: Users only access what they need
- ✅ **Defense in Depth**: Multiple policy layers
- ✅ **Role-Based Access**: Admin, user, and public roles
- ✅ **Data Isolation**: User data properly segregated
- ✅ **Subscription Validation**: Content access controlled
- ✅ **Public Safety**: Guest access limited to safe data

## 📝 Documentation

All RLS policies are documented in:
- `scripts/setup-rls-policies.sql` - Complete policy definitions
- `RLS-SETUP-GUIDE.md` - Detailed policy explanations
- `docs/database-schema.md` - Schema and security design

**Estimated time to complete: 15-30 minutes**

Once completed, the database will be production-ready with enterprise-grade security! 🚀