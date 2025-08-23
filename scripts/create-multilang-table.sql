-- Create content_translations table for multi-language content storage

-- First check if table exists
CREATE TABLE IF NOT EXISTS content_translations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content_type TEXT NOT NULL CHECK (content_type IN ('course', 'lesson', 'category', 'organization', 'testimonial', 'cms_content')),
  content_id UUID NOT NULL,
  field_name TEXT NOT NULL,
  translations JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  
  -- Ensure one translation record per content item + field combination
  UNIQUE(content_type, content_id, field_name)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_content_translations_content_type ON content_translations(content_type);
CREATE INDEX IF NOT EXISTS idx_content_translations_content_id ON content_translations(content_id);
CREATE INDEX IF NOT EXISTS idx_content_translations_field_name ON content_translations(field_name);
CREATE INDEX IF NOT EXISTS idx_content_translations_created_by ON content_translations(created_by);
CREATE INDEX IF NOT EXISTS idx_content_translations_updated_at ON content_translations(updated_at);

-- Create GIN index for JSONB translations column for efficient querying
CREATE INDEX IF NOT EXISTS idx_content_translations_translations_gin ON content_translations USING GIN(translations);

-- Enable RLS
ALTER TABLE content_translations ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Allow public read access to published content translations
CREATE POLICY IF NOT EXISTS "Public can view published content translations" ON content_translations
  FOR SELECT USING (true);

-- Allow authenticated users to view all translations (for editors)
CREATE POLICY IF NOT EXISTS "Authenticated users can view all translations" ON content_translations
  FOR SELECT USING (auth.role() = 'authenticated');

-- Only admins can insert/update/delete translations
CREATE POLICY IF NOT EXISTS "Admins can manage all translations" ON content_translations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND role IN ('ADMIN')
    )
  );

-- Content creators can manage their own content translations
CREATE POLICY IF NOT EXISTS "Users can manage own content translations" ON content_translations
  FOR ALL USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND role IN ('ORGANIZATION_ADMIN')
    )
  );

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_content_translations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS content_translations_updated_at ON content_translations;
CREATE TRIGGER content_translations_updated_at
  BEFORE UPDATE ON content_translations
  FOR EACH ROW
  EXECUTE FUNCTION update_content_translations_updated_at();

-- Add helper function to get localized text
CREATE OR REPLACE FUNCTION get_localized_text(
  translations JSONB,
  language TEXT DEFAULT 'ar',
  fallback_language TEXT DEFAULT 'ar'
) RETURNS TEXT AS $$
DECLARE
  result TEXT;
BEGIN
  -- Try requested language first
  result := translations ->> language;
  IF result IS NOT NULL AND trim(result) != '' THEN
    RETURN result;
  END IF;
  
  -- Try fallback language
  IF fallback_language != language THEN
    result := translations ->> fallback_language;
    IF result IS NOT NULL AND trim(result) != '' THEN
      RETURN result;
    END IF;
  END IF;
  
  -- Try any available language
  FOR language IN SELECT jsonb_object_keys(translations) LOOP
    result := translations ->> language;
    IF result IS NOT NULL AND trim(result) != '' THEN
      RETURN result;
    END IF;
  END LOOP;
  
  RETURN '';
END;
$$ LANGUAGE plpgsql;

-- Add validation function for translations
CREATE OR REPLACE FUNCTION validate_translations(translations JSONB)
RETURNS BOOLEAN AS $$
DECLARE
  supported_langs TEXT[] := ARRAY['ar', 'en', 'es', 'fr'];
  lang TEXT;
BEGIN
  -- Check if translations is a valid JSONB object
  IF jsonb_typeof(translations) != 'object' THEN
    RETURN FALSE;
  END IF;
  
  -- Check if all keys are supported languages
  FOR lang IN SELECT jsonb_object_keys(translations) LOOP
    IF NOT (lang = ANY(supported_langs)) THEN
      RETURN FALSE;
    END IF;
  END LOOP;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Add check constraint for translations validation (only if it doesn't exist)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints 
    WHERE constraint_name = 'check_translations_valid' 
    AND table_name = 'content_translations'
  ) THEN
    ALTER TABLE content_translations 
    ADD CONSTRAINT check_translations_valid 
    CHECK (validate_translations(translations));
  END IF;
END;
$$;