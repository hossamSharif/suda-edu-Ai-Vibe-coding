-- Row Level Security (RLS) Policies Setup for Educational Platform
-- This script sets up comprehensive RLS policies for all tables
-- Run this in your Supabase SQL Editor after creating the tables

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE examination_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users 
    WHERE id = user_id AND role = 'ADMIN'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user is organization admin
CREATE OR REPLACE FUNCTION is_org_admin(user_id UUID, org_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users 
    WHERE id = user_id 
    AND (role = 'ADMIN' OR (role = 'ORGANIZATION_ADMIN' AND id = user_id))
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user has active subscription to course
CREATE OR REPLACE FUNCTION has_active_subscription(user_id UUID, course_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM subscriptions 
    WHERE user_id = user_id 
    AND course_id = course_id 
    AND status = 'ACTIVE'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================
-- USER POLICIES
-- =====================

-- Users can view their own profile
CREATE POLICY "users_select_own" ON users
  FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile  
CREATE POLICY "users_update_own" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Admins can view all users
CREATE POLICY "users_select_admin" ON users
  FOR SELECT USING (is_admin(auth.uid()));

-- Admins can update any user
CREATE POLICY "users_update_admin" ON users
  FOR UPDATE USING (is_admin(auth.uid()));

-- Admins can delete users
CREATE POLICY "users_delete_admin" ON users
  FOR DELETE USING (is_admin(auth.uid()));

-- Users can be created (registration)
CREATE POLICY "users_insert_registration" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- =====================
-- ORGANIZATION POLICIES
-- =====================

-- Everyone can view active organizations (public info)
CREATE POLICY "organizations_select_public" ON organizations
  FOR SELECT USING (is_active = true);

-- Admins can view all organizations
CREATE POLICY "organizations_select_admin" ON organizations
  FOR SELECT USING (is_admin(auth.uid()));

-- Admins can manage organizations
CREATE POLICY "organizations_insert_admin" ON organizations
  FOR INSERT WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "organizations_update_admin" ON organizations
  FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "organizations_delete_admin" ON organizations
  FOR DELETE USING (is_admin(auth.uid()));

-- =====================
-- CATEGORY POLICIES
-- =====================

-- Everyone can view visible categories
CREATE POLICY "categories_select_public" ON categories
  FOR SELECT USING (is_visible = true);

-- Admins can view all categories
CREATE POLICY "categories_select_admin" ON categories
  FOR SELECT USING (is_admin(auth.uid()));

-- Admins can manage categories
CREATE POLICY "categories_insert_admin" ON categories
  FOR INSERT WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "categories_update_admin" ON categories
  FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "categories_delete_admin" ON categories
  FOR DELETE USING (is_admin(auth.uid()));

-- =====================
-- COURSE POLICIES
-- =====================

-- Everyone can view public and approved courses
CREATE POLICY "courses_select_public" ON courses
  FOR SELECT USING (is_public = true AND is_approved = true);

-- Users can view courses they are subscribed to
CREATE POLICY "courses_select_subscribed" ON courses
  FOR SELECT USING (
    auth.uid() IS NOT NULL AND 
    has_active_subscription(auth.uid(), id)
  );

-- Admins can view all courses
CREATE POLICY "courses_select_admin" ON courses
  FOR SELECT USING (is_admin(auth.uid()));

-- Admins can manage courses
CREATE POLICY "courses_insert_admin" ON courses
  FOR INSERT WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "courses_update_admin" ON courses
  FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "courses_delete_admin" ON courses
  FOR DELETE USING (is_admin(auth.uid()));

-- =====================
-- MODULE POLICIES
-- =====================

-- Users can view modules of courses they have access to
CREATE POLICY "modules_select_access" ON modules
  FOR SELECT USING (
    -- Public published modules of public courses
    (is_published = true AND EXISTS (
      SELECT 1 FROM courses 
      WHERE id = course_id 
      AND is_public = true 
      AND is_approved = true
    ))
    OR
    -- Modules of courses user is subscribed to
    (auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM courses c
      JOIN subscriptions s ON s.course_id = c.id
      WHERE c.id = course_id
      AND s.user_id = auth.uid()
      AND s.status = 'ACTIVE'
    ))
    OR
    -- Admin access
    is_admin(auth.uid())
  );

-- Admins can manage modules
CREATE POLICY "modules_insert_admin" ON modules
  FOR INSERT WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "modules_update_admin" ON modules
  FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "modules_delete_admin" ON modules
  FOR DELETE USING (is_admin(auth.uid()));

-- =====================
-- LESSON POLICIES  
-- =====================

-- Users can view lessons they have access to
CREATE POLICY "lessons_select_access" ON lessons
  FOR SELECT USING (
    -- Preview lessons of public courses
    (is_preview = true AND EXISTS (
      SELECT 1 FROM modules m
      JOIN courses c ON c.id = m.course_id
      WHERE m.id = module_id
      AND c.is_public = true 
      AND c.is_approved = true
    ))
    OR
    -- Published lessons of subscribed courses
    (is_published = true AND auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM modules m
      JOIN courses c ON c.id = m.course_id
      JOIN subscriptions s ON s.course_id = c.id
      WHERE m.id = module_id
      AND s.user_id = auth.uid()
      AND s.status = 'ACTIVE'
    ))
    OR
    -- Admin access
    is_admin(auth.uid())
  );

-- Admins can manage lessons
CREATE POLICY "lessons_insert_admin" ON lessons
  FOR INSERT WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "lessons_update_admin" ON lessons
  FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "lessons_delete_admin" ON lessons
  FOR DELETE USING (is_admin(auth.uid()));

-- =====================
-- EXAMINATION POLICIES
-- =====================

-- Users can view examinations of courses they're subscribed to
CREATE POLICY "examinations_select_subscribed" ON examinations
  FOR SELECT USING (
    (is_published = true AND auth.uid() IS NOT NULL AND 
     has_active_subscription(auth.uid(), course_id))
    OR
    is_admin(auth.uid())
  );

-- Admins can manage examinations
CREATE POLICY "examinations_insert_admin" ON examinations
  FOR INSERT WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "examinations_update_admin" ON examinations
  FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "examinations_delete_admin" ON examinations
  FOR DELETE USING (is_admin(auth.uid()));

-- =====================
-- QUESTION POLICIES
-- =====================

-- Users can view questions of examinations they can access (without answers)
CREATE POLICY "questions_select_subscribed" ON questions
  FOR SELECT USING (
    (auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM examinations e
      WHERE e.id = examination_id
      AND e.is_published = true
      AND has_active_subscription(auth.uid(), e.course_id)
    ))
    OR
    is_admin(auth.uid())
  );

-- Admins can manage questions
CREATE POLICY "questions_insert_admin" ON questions
  FOR INSERT WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "questions_update_admin" ON questions
  FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "questions_delete_admin" ON questions
  FOR DELETE USING (is_admin(auth.uid()));

-- =====================
-- SUBSCRIPTION POLICIES
-- =====================

-- Users can view their own subscriptions
CREATE POLICY "subscriptions_select_own" ON subscriptions
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create subscriptions for themselves
CREATE POLICY "subscriptions_insert_own" ON subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own subscriptions (for status tracking)
CREATE POLICY "subscriptions_update_own" ON subscriptions
  FOR UPDATE USING (auth.uid() = user_id);

-- Admins can view and manage all subscriptions
CREATE POLICY "subscriptions_select_admin" ON subscriptions
  FOR SELECT USING (is_admin(auth.uid()));

CREATE POLICY "subscriptions_update_admin" ON subscriptions
  FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "subscriptions_delete_admin" ON subscriptions
  FOR DELETE USING (is_admin(auth.uid()));

-- =====================
-- EXAMINATION SUBMISSION POLICIES
-- =====================

-- Users can view their own submissions
CREATE POLICY "submissions_select_own" ON examination_submissions
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create their own submissions
CREATE POLICY "submissions_insert_own" ON examination_submissions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own submissions (auto-save, submit)
CREATE POLICY "submissions_update_own" ON examination_submissions
  FOR UPDATE USING (
    auth.uid() = user_id AND 
    status IN ('IN_PROGRESS', 'SUBMITTED')
  );

-- Admins and evaluators can view submissions for evaluation
CREATE POLICY "submissions_select_evaluator" ON examination_submissions
  FOR SELECT USING (
    is_admin(auth.uid()) OR
    (auth.uid() = evaluated_by AND status IN ('UNDER_EVALUATION', 'EVALUATION_COMPLETE'))
  );

-- Admins can update submissions for evaluation
CREATE POLICY "submissions_update_admin" ON examination_submissions
  FOR UPDATE USING (is_admin(auth.uid()));

-- =====================
-- ANSWER POLICIES
-- =====================

-- Users can view their own answers
CREATE POLICY "answers_select_own" ON answers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM examination_submissions es
      WHERE es.id = submission_id
      AND es.user_id = auth.uid()
    )
  );

-- Users can create/update their own answers (auto-save)
CREATE POLICY "answers_insert_own" ON answers
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM examination_submissions es
      WHERE es.id = submission_id
      AND es.user_id = auth.uid()
      AND es.status IN ('IN_PROGRESS', 'SUBMITTED')
    )
  );

CREATE POLICY "answers_update_own" ON answers
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM examination_submissions es
      WHERE es.id = submission_id
      AND es.user_id = auth.uid()
      AND es.status IN ('IN_PROGRESS', 'SUBMITTED')
    )
  );

-- Admins can view and evaluate all answers
CREATE POLICY "answers_select_admin" ON answers
  FOR SELECT USING (is_admin(auth.uid()));

CREATE POLICY "answers_update_admin" ON answers
  FOR UPDATE USING (is_admin(auth.uid()));

-- =====================
-- CERTIFICATE POLICIES
-- =====================

-- Users can view their own certificates
CREATE POLICY "certificates_select_own" ON certificates
  FOR SELECT USING (auth.uid() = user_id);

-- Public verification of certificates (by verification code)
CREATE POLICY "certificates_select_public_verify" ON certificates
  FOR SELECT USING (
    verification_code IS NOT NULL AND
    is_revoked = false
  );

-- Admins can view and manage all certificates
CREATE POLICY "certificates_select_admin" ON certificates
  FOR SELECT USING (is_admin(auth.uid()));

CREATE POLICY "certificates_insert_admin" ON certificates
  FOR INSERT WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "certificates_update_admin" ON certificates
  FOR UPDATE USING (is_admin(auth.uid()));

-- =====================
-- REVIEW POLICIES
-- =====================

-- Everyone can view approved reviews
CREATE POLICY "reviews_select_approved" ON reviews
  FOR SELECT USING (status = 'APPROVED');

-- Users can view their own reviews (regardless of status)
CREATE POLICY "reviews_select_own" ON reviews
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create reviews for courses they're subscribed to
CREATE POLICY "reviews_insert_subscribed" ON reviews
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    has_active_subscription(auth.uid(), course_id)
  );

-- Users can update their own reviews
CREATE POLICY "reviews_update_own" ON reviews
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own reviews
CREATE POLICY "reviews_delete_own" ON reviews
  FOR DELETE USING (auth.uid() = user_id);

-- Admins can view and moderate all reviews
CREATE POLICY "reviews_select_admin" ON reviews
  FOR SELECT USING (is_admin(auth.uid()));

CREATE POLICY "reviews_update_admin" ON reviews
  FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "reviews_delete_admin" ON reviews
  FOR DELETE USING (is_admin(auth.uid()));

-- =====================
-- REFRESH PERMISSIONS
-- =====================

-- Grant necessary permissions to authenticated users
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Grant permissions to service role (for server-side operations)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

COMMIT;