-- Function to increment enrollment count for a course
CREATE OR REPLACE FUNCTION increment_enrollment_count(course_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE courses
  SET 
    enrollment_count = COALESCE(enrollment_count, 0) + 1,
    updated_at = NOW()
  WHERE id = course_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION increment_enrollment_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION increment_enrollment_count(UUID) TO service_role;