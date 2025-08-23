-- Add subscription lifecycle management columns to existing subscriptions table
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS access_expires_at TIMESTAMPTZ;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS expiry_warning_sent BOOLEAN DEFAULT FALSE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS final_warning_sent BOOLEAN DEFAULT FALSE;

-- Create subscription activities table for audit trail
CREATE TABLE IF NOT EXISTS subscription_activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('extended', 'canceled', 'renewed', 'expired', 'warning_sent')),
  details JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Indexes for performance
  INDEX idx_subscription_activities_subscription_id (subscription_id),
  INDEX idx_subscription_activities_type (activity_type),
  INDEX idx_subscription_activities_created_at (created_at)
);

-- Create subscription renewal requests table (for user-initiated renewals)
CREATE TABLE IF NOT EXISTS subscription_renewal_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  original_subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  requested_duration TEXT NOT NULL CHECK (requested_duration IN ('monthly', 'yearly')),
  requested_payment_method TEXT NOT NULL CHECK (requested_payment_method IN ('STRIPE', 'BANK_TRANSFER', 'CASH')),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'REJECTED')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  processed_by UUID REFERENCES user_profiles(id),
  
  -- Indexes
  INDEX idx_renewal_requests_original_subscription (original_subscription_id),
  INDEX idx_renewal_requests_status (status),
  INDEX idx_renewal_requests_created_at (created_at)
);

-- Create subscription lifecycle settings table (for platform configuration)
CREATE TABLE IF NOT EXISTS subscription_lifecycle_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES user_profiles(id)
);

-- Insert default lifecycle settings
INSERT INTO subscription_lifecycle_settings (setting_key, setting_value, description) VALUES
  ('early_warning_days', '7', 'Days before expiry to send early warning email'),
  ('final_warning_days', '1', 'Days before expiry to send final warning email'),
  ('auto_expire_enabled', 'true', 'Whether to automatically expire subscriptions'),
  ('renewal_grace_period_days', '7', 'Days after expiry to allow renewal'),
  ('default_subscription_duration', '"monthly"', 'Default duration for new subscriptions')
ON CONFLICT (setting_key) DO NOTHING;

-- Create function to automatically set expiry dates for new subscriptions
CREATE OR REPLACE FUNCTION set_subscription_expiry()
RETURNS TRIGGER AS $$
BEGIN
  -- Only set expiry for non-lifetime subscriptions
  IF NEW.subscription_type != 'LIFETIME' AND NEW.access_expires_at IS NULL THEN
    -- Get default duration from settings
    DECLARE
      default_duration TEXT;
    BEGIN
      SELECT setting_value::TEXT INTO default_duration 
      FROM subscription_lifecycle_settings 
      WHERE setting_key = 'default_subscription_duration';
      
      -- Remove quotes from JSON string
      default_duration := TRIM(BOTH '"' FROM default_duration);
      
      -- Calculate expiry based on duration
      CASE default_duration
        WHEN 'monthly' THEN
          NEW.access_expires_at := NOW() + INTERVAL '1 month';
        WHEN 'yearly' THEN  
          NEW.access_expires_at := NOW() + INTERVAL '1 year';
        ELSE
          NEW.access_expires_at := NOW() + INTERVAL '1 month';
      END CASE;
    END;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically set expiry dates
DROP TRIGGER IF EXISTS subscription_set_expiry_trigger ON subscriptions;
CREATE TRIGGER subscription_set_expiry_trigger
  BEFORE INSERT ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION set_subscription_expiry();

-- Create function to check for expiring subscriptions (for scheduled jobs)
CREATE OR REPLACE FUNCTION check_expiring_subscriptions()
RETURNS TABLE (
  subscription_id UUID,
  user_email TEXT,
  course_title TEXT,
  expires_at TIMESTAMPTZ,
  days_until_expiry INTEGER,
  warning_type TEXT
) AS $$
DECLARE
  early_warning_days INTEGER;
  final_warning_days INTEGER;
BEGIN
  -- Get warning periods from settings
  SELECT setting_value::INTEGER INTO early_warning_days 
  FROM subscription_lifecycle_settings 
  WHERE setting_key = 'early_warning_days';
  
  SELECT setting_value::INTEGER INTO final_warning_days
  FROM subscription_lifecycle_settings 
  WHERE setting_key = 'final_warning_days';
  
  -- Return expiring subscriptions
  RETURN QUERY
  SELECT 
    s.id,
    up.email,
    c.title,
    s.access_expires_at,
    EXTRACT(DAY FROM s.access_expires_at - NOW())::INTEGER,
    CASE 
      WHEN s.access_expires_at <= NOW() + (final_warning_days || ' days')::INTERVAL 
        AND NOT s.final_warning_sent THEN 'final'
      WHEN s.access_expires_at <= NOW() + (early_warning_days || ' days')::INTERVAL 
        AND NOT s.expiry_warning_sent THEN 'early'
      ELSE NULL
    END as warning_type
  FROM subscriptions s
  JOIN user_profiles up ON s.user_id = up.id
  JOIN courses c ON s.course_id = c.id
  WHERE 
    s.status = 'ACTIVE'
    AND s.access_expires_at IS NOT NULL
    AND s.access_expires_at > NOW()
    AND (
      (s.access_expires_at <= NOW() + (early_warning_days || ' days')::INTERVAL AND NOT s.expiry_warning_sent)
      OR 
      (s.access_expires_at <= NOW() + (final_warning_days || ' days')::INTERVAL AND NOT s.final_warning_sent)
    )
  ORDER BY s.access_expires_at ASC;
END;
$$ LANGUAGE plpgsql;

-- Create function to expire subscriptions automatically
CREATE OR REPLACE FUNCTION expire_subscriptions()
RETURNS TABLE (expired_subscription_id UUID) AS $$
BEGIN
  -- Update expired subscriptions
  UPDATE subscriptions 
  SET 
    status = 'EXPIRED',
    updated_at = NOW()
  WHERE 
    status = 'ACTIVE'
    AND access_expires_at IS NOT NULL
    AND access_expires_at < NOW()
  RETURNING id INTO expired_subscription_id;
  
  -- Log the expiry activities
  INSERT INTO subscription_activities (subscription_id, activity_type, details)
  SELECT 
    id,
    'expired',
    jsonb_build_object(
      'expired_at', NOW(),
      'automatic', true
    )
  FROM subscriptions
  WHERE id = expired_subscription_id;
  
  RETURN QUERY
  SELECT id FROM subscriptions 
  WHERE status = 'EXPIRED' 
    AND updated_at >= NOW() - INTERVAL '1 minute';
END;
$$ LANGUAGE plpgsql;

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_subscriptions_expiry_active 
  ON subscriptions(access_expires_at) 
  WHERE status = 'ACTIVE' AND access_expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_subscriptions_warning_flags 
  ON subscriptions(expiry_warning_sent, final_warning_sent, access_expires_at) 
  WHERE status = 'ACTIVE';

-- Add RLS policies for new tables
ALTER TABLE subscription_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_renewal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_lifecycle_settings ENABLE ROW LEVEL SECURITY;

-- Policies for subscription_activities
CREATE POLICY "Users can view their own subscription activities" 
  ON subscription_activities FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM subscriptions s 
      WHERE s.id = subscription_activities.subscription_id 
        AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all subscription activities" 
  ON subscription_activities FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );

-- Policies for subscription_renewal_requests  
CREATE POLICY "Users can view their own renewal requests" 
  ON subscription_renewal_requests FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM subscriptions s 
      WHERE s.id = subscription_renewal_requests.original_subscription_id 
        AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create renewal requests for their subscriptions" 
  ON subscription_renewal_requests FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM subscriptions s 
      WHERE s.id = subscription_renewal_requests.original_subscription_id 
        AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all renewal requests" 
  ON subscription_renewal_requests FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );

-- Policies for lifecycle settings (Admin only)
CREATE POLICY "Admins can manage lifecycle settings" 
  ON subscription_lifecycle_settings FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );