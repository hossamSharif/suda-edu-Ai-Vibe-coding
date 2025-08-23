-- Create course workflow tables for approval and publishing workflow

-- First, update courses table to include workflow status
ALTER TABLE courses 
ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'DRAFT' 
CHECK (approval_status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_REVISION', 'APPROVED', 'PUBLISHED', 'ARCHIVED', 'REJECTED'));

ALTER TABLE courses 
ADD COLUMN IF NOT EXISTS workflow_updated_at TIMESTAMPTZ DEFAULT NOW();

-- Create course_workflow_logs table for tracking workflow history
CREATE TABLE IF NOT EXISTS course_workflow_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  from_status TEXT NOT NULL,
  to_status TEXT NOT NULL,
  action TEXT NOT NULL,
  performed_by UUID REFERENCES auth.users(id),
  comment TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT fk_course_workflow_logs_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT valid_from_status CHECK (from_status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_REVISION', 'APPROVED', 'PUBLISHED', 'ARCHIVED', 'REJECTED')),
  CONSTRAINT valid_to_status CHECK (to_status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_REVISION', 'APPROVED', 'PUBLISHED', 'ARCHIVED', 'REJECTED')),
  CONSTRAINT valid_action CHECK (action IN ('SUBMIT_FOR_REVIEW', 'START_REVIEW', 'REQUEST_REVISION', 'APPROVE', 'REJECT', 'PUBLISH', 'UNPUBLISH', 'ARCHIVE', 'RESTORE'))
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_course_workflow_logs_course_id ON course_workflow_logs(course_id);
CREATE INDEX IF NOT EXISTS idx_course_workflow_logs_performed_by ON course_workflow_logs(performed_by);
CREATE INDEX IF NOT EXISTS idx_course_workflow_logs_created_at ON course_workflow_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_course_workflow_logs_from_status ON course_workflow_logs(from_status);
CREATE INDEX IF NOT EXISTS idx_course_workflow_logs_to_status ON course_workflow_logs(to_status);
CREATE INDEX IF NOT EXISTS idx_course_workflow_logs_action ON course_workflow_logs(action);

-- Update courses table indexes
CREATE INDEX IF NOT EXISTS idx_courses_approval_status ON courses(approval_status);
CREATE INDEX IF NOT EXISTS idx_courses_workflow_updated_at ON courses(workflow_updated_at);

-- Enable RLS on workflow tables
ALTER TABLE course_workflow_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for course_workflow_logs

-- Admins can view all workflow logs
CREATE POLICY IF NOT EXISTS "Admins can view all workflow logs" ON course_workflow_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND role IN ('ADMIN')
    )
  );

-- Course creators can view their course workflow logs  
CREATE POLICY IF NOT EXISTS "Course creators can view own course workflow logs" ON course_workflow_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM courses 
      WHERE id = course_workflow_logs.course_id 
      AND created_by = auth.uid()
    )
  );

-- Only admins can insert/update/delete workflow logs
CREATE POLICY IF NOT EXISTS "Admins can manage workflow logs" ON course_workflow_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND role IN ('ADMIN')
    )
  );

-- Create trigger to update workflow_updated_at on courses
CREATE OR REPLACE FUNCTION update_course_workflow_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE courses 
  SET workflow_updated_at = NOW() 
  WHERE id = NEW.course_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS course_workflow_updated_trigger ON course_workflow_logs;
CREATE TRIGGER course_workflow_updated_trigger
  AFTER INSERT ON course_workflow_logs
  FOR EACH ROW
  EXECUTE FUNCTION update_course_workflow_timestamp();

-- Create function to get workflow statistics
CREATE OR REPLACE FUNCTION get_workflow_statistics()
RETURNS TABLE(
  status TEXT,
  count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(c.approval_status, 'DRAFT') as status,
    COUNT(*) as count
  FROM courses c
  GROUP BY COALESCE(c.approval_status, 'DRAFT')
  ORDER BY status;
END;
$$ LANGUAGE plpgsql;

-- Create function to check course approval requirements
CREATE OR REPLACE FUNCTION check_course_approval_requirements(course_id_param UUID)
RETURNS TABLE(
  requirement TEXT,
  is_met BOOLEAN,
  message TEXT
) AS $$
BEGIN
  RETURN QUERY
  WITH course_data AS (
    SELECT 
      c.*,
      COUNT(m.id) as module_count,
      COUNT(l.id) as lesson_count,
      COUNT(e.id) as examination_count
    FROM courses c
    LEFT JOIN modules m ON m.course_id = c.id
    LEFT JOIN lessons l ON l.module_id = m.id
    LEFT JOIN examinations e ON e.course_id = c.id
    WHERE c.id = course_id_param
    GROUP BY c.id
  )
  SELECT 'title'::TEXT, (cd.title IS NOT NULL OR cd.title_translations IS NOT NULL)::BOOLEAN, 'Course must have a title'::TEXT FROM course_data cd
  UNION ALL
  SELECT 'description'::TEXT, (cd.description IS NOT NULL OR cd.description_translations IS NOT NULL)::BOOLEAN, 'Course must have a description'::TEXT FROM course_data cd
  UNION ALL
  SELECT 'thumbnail'::TEXT, (cd.thumbnail IS NOT NULL)::BOOLEAN, 'Course must have a thumbnail image'::TEXT FROM course_data cd
  UNION ALL
  SELECT 'modules'::TEXT, (cd.module_count > 0)::BOOLEAN, 'Course must have at least one module'::TEXT FROM course_data cd
  UNION ALL
  SELECT 'lessons'::TEXT, (cd.lesson_count >= 3)::BOOLEAN, 'Course must have at least 3 lessons'::TEXT FROM course_data cd
  UNION ALL
  SELECT 'examination'::TEXT, (cd.examination_count > 0)::BOOLEAN, 'Course must have an examination'::TEXT FROM course_data cd;
END;
$$ LANGUAGE plpgsql;

-- Create function to validate workflow transitions
CREATE OR REPLACE FUNCTION validate_workflow_transition(
  current_status TEXT,
  action TEXT
) RETURNS BOOLEAN AS $$
BEGIN
  -- Define valid transitions
  CASE 
    WHEN current_status = 'DRAFT' AND action IN ('SUBMIT_FOR_REVIEW', 'ARCHIVE') THEN
      RETURN TRUE;
    WHEN current_status = 'SUBMITTED' AND action = 'START_REVIEW' THEN
      RETURN TRUE;
    WHEN current_status = 'UNDER_REVIEW' AND action IN ('APPROVE', 'REQUEST_REVISION', 'REJECT') THEN
      RETURN TRUE;
    WHEN current_status = 'NEEDS_REVISION' AND action IN ('SUBMIT_FOR_REVIEW', 'ARCHIVE') THEN
      RETURN TRUE;
    WHEN current_status = 'APPROVED' AND action IN ('PUBLISH', 'REQUEST_REVISION') THEN
      RETURN TRUE;
    WHEN current_status = 'PUBLISHED' AND action IN ('UNPUBLISH', 'ARCHIVE') THEN
      RETURN TRUE;
    WHEN current_status = 'ARCHIVED' AND action = 'RESTORE' THEN
      RETURN TRUE;
    WHEN current_status = 'REJECTED' AND action IN ('RESTORE', 'ARCHIVE') THEN
      RETURN TRUE;
    ELSE
      RETURN FALSE;
  END CASE;
END;
$$ LANGUAGE plpgsql;

-- Add constraint to ensure valid workflow transitions (commented out for flexibility)
-- ALTER TABLE course_workflow_logs 
-- ADD CONSTRAINT valid_workflow_transition 
-- CHECK (validate_workflow_transition(from_status, action));

-- Create view for course workflow summary
CREATE OR REPLACE VIEW course_workflow_summary AS
SELECT 
  c.id,
  c.title,
  c.approval_status,
  c.is_public,
  c.is_approved,
  c.created_at,
  c.updated_at,
  c.workflow_updated_at,
  c.published_at,
  COALESCE(log_stats.log_count, 0) as workflow_log_count,
  latest_log.action as latest_action,
  latest_log.performed_by as latest_action_by,
  latest_log.created_at as latest_action_at,
  latest_log.comment as latest_comment
FROM courses c
LEFT JOIN (
  SELECT 
    course_id,
    COUNT(*) as log_count
  FROM course_workflow_logs
  GROUP BY course_id
) log_stats ON log_stats.course_id = c.id
LEFT JOIN LATERAL (
  SELECT *
  FROM course_workflow_logs cwl
  WHERE cwl.course_id = c.id
  ORDER BY cwl.created_at DESC
  LIMIT 1
) latest_log ON true;

-- Grant permissions to authenticated users to read the view
GRANT SELECT ON course_workflow_summary TO authenticated;

COMMIT;