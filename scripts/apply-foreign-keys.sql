-- Apply Foreign Key Constraints and Database Relationships
-- This script adds proper foreign key constraints to all tables

-- Drop existing constraints if they exist (ignore errors)
DO $$ 
DECLARE
    constraint_name text;
BEGIN
    -- Get and drop all foreign key constraints
    FOR constraint_name IN 
        SELECT conname 
        FROM pg_constraint 
        WHERE contype = 'f' 
        AND connamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    LOOP
        EXECUTE 'ALTER TABLE ' || quote_ident((SELECT relname FROM pg_class WHERE oid = 
            (SELECT conrelid FROM pg_constraint WHERE conname = constraint_name))) || 
            ' DROP CONSTRAINT IF EXISTS ' || quote_ident(constraint_name);
    END LOOP;
END $$;

-- 1. Organizations table constraints
-- (No foreign keys - this is a root table)

-- 2. Categories table constraints  
ALTER TABLE categories 
ADD CONSTRAINT fk_categories_parent 
FOREIGN KEY (parent_category_id) REFERENCES categories(id) ON DELETE SET NULL;

-- 3. Courses table constraints
ALTER TABLE courses 
ADD CONSTRAINT fk_courses_organization 
FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE courses 
ADD CONSTRAINT fk_courses_category 
FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL;

-- 4. Modules table constraints
ALTER TABLE modules 
ADD CONSTRAINT fk_modules_course 
FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;

-- 5. Lessons table constraints
ALTER TABLE lessons 
ADD CONSTRAINT fk_lessons_module 
FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE;

-- 6. Examinations table constraints
ALTER TABLE examinations 
ADD CONSTRAINT fk_examinations_course 
FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;

ALTER TABLE examinations 
ADD CONSTRAINT fk_examinations_prerequisite 
FOREIGN KEY (prerequisite_course_id) REFERENCES courses(id) ON DELETE SET NULL;

-- 7. Questions table constraints
ALTER TABLE questions 
ADD CONSTRAINT fk_questions_examination 
FOREIGN KEY (examination_id) REFERENCES examinations(id) ON DELETE CASCADE;

-- 8. Subscriptions table constraints
ALTER TABLE subscriptions 
ADD CONSTRAINT fk_subscriptions_user 
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE subscriptions 
ADD CONSTRAINT fk_subscriptions_course 
FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;

ALTER TABLE subscriptions 
ADD CONSTRAINT fk_subscriptions_approved_by 
FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL;

-- 9. Examination Submissions table constraints
ALTER TABLE examination_submissions 
ADD CONSTRAINT fk_submissions_user 
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE examination_submissions 
ADD CONSTRAINT fk_submissions_examination 
FOREIGN KEY (examination_id) REFERENCES examinations(id) ON DELETE CASCADE;

ALTER TABLE examination_submissions 
ADD CONSTRAINT fk_submissions_evaluator 
FOREIGN KEY (evaluated_by) REFERENCES users(id) ON DELETE SET NULL;

-- 10. Answers table constraints
ALTER TABLE answers 
ADD CONSTRAINT fk_answers_submission 
FOREIGN KEY (submission_id) REFERENCES examination_submissions(id) ON DELETE CASCADE;

ALTER TABLE answers 
ADD CONSTRAINT fk_answers_question 
FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;

-- 11. Certificates table constraints
ALTER TABLE certificates 
ADD CONSTRAINT fk_certificates_user 
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE certificates 
ADD CONSTRAINT fk_certificates_course 
FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;

ALTER TABLE certificates 
ADD CONSTRAINT fk_certificates_submission 
FOREIGN KEY (submission_id) REFERENCES examination_submissions(id) ON DELETE CASCADE;

-- 12. Reviews table constraints
ALTER TABLE reviews 
ADD CONSTRAINT fk_reviews_user 
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE reviews 
ADD CONSTRAINT fk_reviews_course 
FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;

ALTER TABLE reviews 
ADD CONSTRAINT fk_reviews_moderator 
FOREIGN KEY (moderated_by) REFERENCES users(id) ON DELETE SET NULL;

-- Add additional business rule constraints

-- Ensure course price is positive for paid courses
ALTER TABLE courses 
ADD CONSTRAINT chk_course_price_positive 
CHECK (
    (subscription_type = 'FREE' AND price IS NULL) OR 
    (subscription_type IN ('PAID', 'OFFLINE_PAYMENT') AND price > 0)
);

-- Ensure examination passing score is between 0 and 100
ALTER TABLE examinations 
ADD CONSTRAINT chk_passing_score_range 
CHECK (passing_score >= 0 AND passing_score <= 100);

-- Ensure question points are positive
ALTER TABLE questions 
ADD CONSTRAINT chk_question_points_positive 
CHECK (points > 0);

-- Ensure review rating is between 1 and 5
ALTER TABLE reviews 
ADD CONSTRAINT chk_review_rating_range 
CHECK (rating >= 1 AND rating <= 5);

-- Ensure certificate is not expired before issued
ALTER TABLE certificates 
ADD CONSTRAINT chk_certificate_expiry 
CHECK (expires_at IS NULL OR expires_at > issued_at);

-- Ensure subscription approved date is after creation
ALTER TABLE subscriptions 
ADD CONSTRAINT chk_subscription_approval_date 
CHECK (approved_at IS NULL OR approved_at >= created_at);

-- Ensure examination submission timing is logical
ALTER TABLE examination_submissions 
ADD CONSTRAINT chk_submission_timing 
CHECK (
    (submitted_at IS NULL) OR 
    (submitted_at >= started_at AND 
     (evaluated_at IS NULL OR evaluated_at >= submitted_at))
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_courses_organization_id ON courses(organization_id);
CREATE INDEX IF NOT EXISTS idx_courses_category_id ON courses(category_id);
CREATE INDEX IF NOT EXISTS idx_modules_course_id ON modules(course_id, display_order);
CREATE INDEX IF NOT EXISTS idx_lessons_module_id ON lessons(module_id, display_order);
CREATE INDEX IF NOT EXISTS idx_questions_examination_id ON questions(examination_id, display_order);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_course_id ON subscriptions(course_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON examination_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_examination_id ON examination_submissions(examination_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON examination_submissions(status);
CREATE INDEX IF NOT EXISTS idx_answers_submission_id ON answers(submission_id);
CREATE INDEX IF NOT EXISTS idx_certificates_user_id ON certificates(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_course_id ON reviews(course_id);

-- Create composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_courses_public_approved ON courses(is_public, is_approved) WHERE is_public = true AND is_approved = true;
CREATE INDEX IF NOT EXISTS idx_submissions_evaluation_queue ON examination_submissions(status, evaluation_priority DESC) WHERE status IN ('SUBMITTED', 'UNDER_EVALUATION');

COMMIT;