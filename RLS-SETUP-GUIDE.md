# Row Level Security (RLS) Setup Guide

This guide explains how to set up and configure Row Level Security policies for the educational platform.

## Overview

Row Level Security (RLS) is implemented to ensure that users can only access data they are authorized to see. The platform uses a comprehensive set of policies that handle:

- **Public Access**: Guest users can view public courses and categories
- **User Access**: Authenticated users can access their own data and subscribed content
- **Admin Access**: Admin users have full access for management purposes
- **Subscription-Based Access**: Content access is controlled by active subscriptions

## Setup Instructions

### 1. Enable RLS on All Tables

The RLS policies are automatically enabled on all tables when you run the setup script:

```bash
# Run in your Supabase SQL Editor
psql -f scripts/setup-rls-policies.sql
```

### 2. Key Helper Functions

The setup creates several helper functions:

#### `is_admin(user_id UUID)`
Checks if a user has admin role.

```sql
SELECT is_admin('user-uuid-here');
```

#### `is_org_admin(user_id UUID, org_id UUID)`
Checks if a user is an organization admin.

#### `has_active_subscription(user_id UUID, course_id UUID)`
Checks if a user has an active subscription to a course.

### 3. Policy Categories

## Public Access Policies

### Organizations
- ✅ Everyone can view active organizations
- 🔒 Only admins can manage organizations

### Categories  
- ✅ Everyone can view visible categories
- 🔒 Only admins can manage categories

### Courses
- ✅ Everyone can view public and approved courses
- 🔒 Enrolled users can view subscribed courses
- 🔒 Only admins can manage courses

## User Data Policies

### User Profiles
- ✅ Users can view/update their own profile
- 🔒 Admins can view/update any profile

### Subscriptions
- ✅ Users can view their own subscriptions
- ✅ Users can create subscriptions for themselves
- 🔒 Admins can manage all subscriptions

### Examination Submissions
- ✅ Users can view their own submissions
- ✅ Users can create/update their own submissions (while in progress)
- 🔒 Admins can view all submissions for evaluation

### Answers
- ✅ Users can view/update their own answers
- 🔒 Admins can evaluate all answers

### Certificates
- ✅ Users can view their own certificates
- ✅ Public verification by certificate code
- 🔒 Admins can manage all certificates

## Content Access Policies

### Modules
- ✅ Users can view modules of public courses
- ✅ Users can view modules of subscribed courses
- 🔒 Admins have full access

### Lessons
- ✅ Everyone can view preview lessons of public courses
- ✅ Users can view published lessons of subscribed courses
- 🔒 Admins have full access

### Examinations
- ✅ Users can view examinations of subscribed courses
- 🔒 Admins can manage all examinations

### Questions
- ✅ Users can view questions of accessible examinations (without answers)
- 🔒 Admins can manage all questions with answers

## Review System Policies

### Reviews
- ✅ Everyone can view approved reviews
- ✅ Users can create reviews for subscribed courses
- ✅ Users can manage their own reviews
- 🔒 Admins can moderate all reviews

## Testing RLS Policies

Run the test script to verify all policies work correctly:

```bash
# Install dependencies if needed
npm install

# Run RLS tests
node scripts/test-rls-policies.js
```

The test script will:
1. Test anonymous access to public data
2. Verify private data is protected
3. Test admin functionality
4. Verify subscription-based access
5. Test helper functions

## Common RLS Scenarios

### Scenario 1: Guest User Browsing
```sql
-- Guest users can view public courses
SELECT * FROM courses WHERE is_public = true AND is_approved = true;

-- Guest users cannot view private data
SELECT * FROM examination_submissions; -- This will return empty
```

### Scenario 2: Student Accessing Content
```sql
-- Students can view their subscribed courses
SELECT c.* FROM courses c 
JOIN subscriptions s ON s.course_id = c.id 
WHERE s.user_id = auth.uid() AND s.status = 'ACTIVE';
```

### Scenario 3: Admin Management
```sql
-- Admins can view all data
SELECT * FROM examination_submissions; -- Full access
SELECT * FROM users; -- Full access
```

## Security Considerations

### Authentication Required
- All user-specific operations require authentication
- Use `auth.uid()` to get current user ID
- Unauthenticated users only get public access

### Role-Based Access
- Admin role provides full platform access
- Organization admin role provides limited management access
- Regular users only access their own data

### Subscription Validation
- Content access is validated through active subscriptions
- Subscription status is checked in real-time
- Expired or inactive subscriptions block content access

## Troubleshooting

### Policy Not Working?
1. Check if RLS is enabled on the table
2. Verify the policy exists and is correctly written
3. Test with different user roles
4. Check helper function outputs

### Common Issues

#### Users Can't Access Their Own Data
```sql
-- Check if user ID matches
SELECT auth.uid(); -- Should return user UUID

-- Check policy conditions
SELECT * FROM users WHERE id = auth.uid();
```

#### Public Content Not Accessible
```sql
-- Check course visibility
SELECT is_public, is_approved FROM courses WHERE id = 'course-id';

-- Check organization status
SELECT is_active FROM organizations WHERE id = 'org-id';
```

#### Subscription Access Issues
```sql
-- Check subscription status
SELECT * FROM subscriptions 
WHERE user_id = auth.uid() AND course_id = 'course-id';

-- Test helper function
SELECT has_active_subscription(auth.uid(), 'course-id');
```

## Performance Optimization

### Index Recommendations
```sql
-- Speed up RLS policy checks
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_courses_public_approved ON courses(is_public, is_approved);
CREATE INDEX idx_subscriptions_user_course_status ON subscriptions(user_id, course_id, status);
CREATE INDEX idx_examination_submissions_user_status ON examination_submissions(user_id, status);
```

### Policy Optimization Tips
- Use efficient WHERE clauses in policies
- Avoid complex JOINs in policies when possible
- Cache frequently used helper function results
- Monitor slow queries and optimize accordingly

## Maintenance

### Regular Tasks
1. **Review Policy Performance**: Monitor slow queries
2. **Update Policies**: When adding new features
3. **Test Access**: Regularly verify policies work as expected
4. **Clean Up**: Remove unused helper functions

### Policy Updates
When updating policies:
1. Test changes in development first
2. Document policy changes
3. Run test suite after updates
4. Monitor for any access issues

## Security Best Practices

### Policy Design
- Always use principle of least privilege
- Explicitly deny rather than implicitly allow
- Test all access scenarios
- Document policy intentions

### Helper Functions
- Use `SECURITY DEFINER` for admin checks
- Validate all parameters
- Keep functions simple and fast
- Cache results when appropriate

This RLS setup ensures comprehensive security while maintaining performance and usability for the educational platform.