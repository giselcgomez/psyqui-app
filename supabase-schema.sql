-- ============================================
-- PSYQUI - Complete Database Schema for Supabase
-- ============================================
-- Run this script in Supabase SQL Editor whenever you update the dev database schema
-- This ensures production (Supabase) stays in sync with development (Replit PostgreSQL)
--
-- IMPORTANT: This script is safe to run multiple times
-- - CREATE TABLE IF NOT EXISTS: Creates new tables only if they don't exist
-- - ALTER TABLE with IF NOT EXISTS checks: Adds columns only if missing
-- ============================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'therapist',
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Add columns to existing users table (safe if already present)
DO $$ 
BEGIN
    -- Invitation system fields
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'invitation_token') THEN
        ALTER TABLE users ADD COLUMN invitation_token TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'invitation_status') THEN
        ALTER TABLE users ADD COLUMN invitation_status TEXT DEFAULT 'pending';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'invitation_expires_at') THEN
        ALTER TABLE users ADD COLUMN invitation_expires_at TIMESTAMP;
    END IF;
    
    -- Subscription/tier fields
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'subscription_tier') THEN
        ALTER TABLE users ADD COLUMN subscription_tier TEXT DEFAULT 'free';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'subscription_status') THEN
        ALTER TABLE users ADD COLUMN subscription_status TEXT DEFAULT 'trial';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'billing_date') THEN
        ALTER TABLE users ADD COLUMN billing_date TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'trial_ends_at') THEN
        ALTER TABLE users ADD COLUMN trial_ends_at TIMESTAMP;
    END IF;
    
    -- Stripe integration fields (per-therapist)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'stripe_secret_key') THEN
        ALTER TABLE users ADD COLUMN stripe_secret_key TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'stripe_publishable_key') THEN
        ALTER TABLE users ADD COLUMN stripe_publishable_key TEXT;
    END IF;
    
    -- Password reset fields
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'reset_password_token') THEN
        ALTER TABLE users ADD COLUMN reset_password_token TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'reset_password_expires') THEN
        ALTER TABLE users ADD COLUMN reset_password_expires TIMESTAMP;
    END IF;
    
    -- Timezone field (for international support)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'timezone') THEN
        ALTER TABLE users ADD COLUMN timezone TEXT NOT NULL DEFAULT 'America/Mexico_City';
    END IF;
END $$;

-- ============================================
-- CLIENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS clients (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  therapist_id VARCHAR NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  date_of_birth TEXT,
  address TEXT,
  emergency_contact TEXT,
  notes TEXT,
  notification_preferences TEXT DEFAULT 'both',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Add notification preferences column (safe if already present)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'notification_preferences') THEN
        ALTER TABLE clients ADD COLUMN notification_preferences TEXT DEFAULT 'both';
    END IF;
END $$;

-- ============================================
-- APPOINTMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS appointments (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  therapist_id VARCHAR NOT NULL REFERENCES users(id),
  client_id VARCHAR REFERENCES clients(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  client_phone TEXT,
  time TEXT NOT NULL,
  session_type TEXT NOT NULL,
  location_type TEXT NOT NULL DEFAULT 'presencial',
  status TEXT NOT NULL,
  date TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Pendiente',
  payment_method TEXT,
  session_price INTEGER DEFAULT 0,
  amount_paid INTEGER DEFAULT 0,
  payment_date TEXT,
  payment_notes TEXT
);

-- Add Stripe and notification tracking columns to existing appointments table
DO $$ 
BEGIN
    -- Stripe payment columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'stripe_payment_link') THEN
        ALTER TABLE appointments ADD COLUMN stripe_payment_link TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'stripe_payment_id') THEN
        ALTER TABLE appointments ADD COLUMN stripe_payment_id TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'stripe_paid_at') THEN
        ALTER TABLE appointments ADD COLUMN stripe_paid_at TIMESTAMP;
    END IF;
    
    -- Platform Stripe commission tracking columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'stripe_account_type') THEN
        ALTER TABLE appointments ADD COLUMN stripe_account_type TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'commission_amount') THEN
        ALTER TABLE appointments ADD COLUMN commission_amount NUMERIC(10,2);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'therapist_net_amount') THEN
        ALTER TABLE appointments ADD COLUMN therapist_net_amount NUMERIC(10,2);
    END IF;
    
    -- Notification tracking columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'last_reminder_sent') THEN
        ALTER TABLE appointments ADD COLUMN last_reminder_sent TIMESTAMP;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'payment_reminder_count') THEN
        ALTER TABLE appointments ADD COLUMN payment_reminder_count INTEGER DEFAULT 0;
    END IF;
END $$;

-- ============================================
-- SESSION NOTES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS session_notes (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  therapist_id VARCHAR NOT NULL REFERENCES users(id),
  appointment_id VARCHAR NOT NULL REFERENCES appointments(id),
  client_id VARCHAR NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  notes TEXT,
  diagnosis TEXT,
  treatment_plan TEXT,
  follow_up_notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- SESSION TRANSCRIPTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS session_transcriptions (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  therapist_id VARCHAR NOT NULL REFERENCES users(id),
  appointment_id VARCHAR NOT NULL REFERENCES appointments(id),
  client_id VARCHAR NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  meeting_id TEXT,
  transcription_text TEXT,
  ai_summary TEXT,
  key_insights TEXT[],
  sentiment TEXT,
  duration INTEGER,
  processing_status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- RESOURCES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS resources (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL,
  file_url TEXT NOT NULL,
  category TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'free',
  thumbnail_url TEXT,
  duration_minutes INTEGER,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Add two-tiered resource library columns (safe if already present)
DO $$ 
DECLARE
  admin_user_id VARCHAR;
BEGIN
    -- Get admin user ID for default value
    SELECT id INTO admin_user_id FROM users WHERE username = 'admin' LIMIT 1;
    
    -- Add is_system_wide column (0=therapist exclusive, 1=system-wide admin resource)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'resources' AND column_name = 'is_system_wide') THEN
        ALTER TABLE resources ADD COLUMN is_system_wide INTEGER NOT NULL DEFAULT 1;
    END IF;
    
    -- Add created_by_id column (tracks which user created the resource)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'resources' AND column_name = 'created_by_id') THEN
        IF admin_user_id IS NOT NULL THEN
            EXECUTE format('ALTER TABLE resources ADD COLUMN created_by_id VARCHAR NOT NULL DEFAULT %L REFERENCES users(id)', admin_user_id);
        ELSE
            -- If no admin exists yet, add column without default (will fail if there are existing rows)
            ALTER TABLE resources ADD COLUMN created_by_id VARCHAR NOT NULL REFERENCES users(id);
        END IF;
    END IF;
END $$;

-- ============================================
-- THERAPIST BALANCES TABLE (Platform Stripe)
-- ============================================
CREATE TABLE IF NOT EXISTS therapist_balances (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  therapist_id VARCHAR NOT NULL UNIQUE REFERENCES users(id),
  total_earned INTEGER NOT NULL DEFAULT 0,
  total_commission INTEGER NOT NULL DEFAULT 0,
  available_balance INTEGER NOT NULL DEFAULT 0,
  total_paid_out INTEGER NOT NULL DEFAULT 0,
  last_payout_date TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- NOTIFICATIONS LOG TABLE (Automated Notifications)
-- ============================================
CREATE TABLE IF NOT EXISTS notifications_log (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  therapist_id VARCHAR NOT NULL REFERENCES users(id),
  appointment_id VARCHAR NOT NULL,
  client_id VARCHAR REFERENCES clients(id),
  recipient_type VARCHAR(20) NOT NULL CHECK (recipient_type IN ('client', 'therapist')),
  notification_type VARCHAR(50) NOT NULL,
  channel VARCHAR(20) NOT NULL CHECK (channel IN ('email', 'whatsapp')),
  recipient_contact VARCHAR NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('sent', 'failed')),
  error_message TEXT,
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- INDEXES (Optional but recommended for performance)
-- ============================================
CREATE INDEX IF NOT EXISTS idx_clients_therapist_id ON clients(therapist_id);
CREATE INDEX IF NOT EXISTS idx_appointments_therapist_id ON appointments(therapist_id);
CREATE INDEX IF NOT EXISTS idx_appointments_client_id ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
CREATE INDEX IF NOT EXISTS idx_session_notes_therapist_id ON session_notes(therapist_id);
CREATE INDEX IF NOT EXISTS idx_session_notes_client_id ON session_notes(client_id);
CREATE INDEX IF NOT EXISTS idx_session_transcriptions_therapist_id ON session_transcriptions(therapist_id);
CREATE INDEX IF NOT EXISTS idx_resources_category ON resources(category);
CREATE INDEX IF NOT EXISTS idx_resources_tier ON resources(tier);
CREATE INDEX IF NOT EXISTS idx_therapist_balances_therapist_id ON therapist_balances(therapist_id);
CREATE INDEX IF NOT EXISTS idx_notifications_log_therapist_id ON notifications_log(therapist_id);
CREATE INDEX IF NOT EXISTS idx_notifications_log_appointment_id ON notifications_log(appointment_id);
CREATE INDEX IF NOT EXISTS idx_notifications_log_sent_at ON notifications_log(sent_at);

-- ============================================
-- COMMENTS (Documentation)
-- ============================================
COMMENT ON TABLE users IS 'Therapist and admin user accounts with subscription management';
COMMENT ON TABLE clients IS 'Client information - isolated by therapist_id for multi-tenancy';
COMMENT ON TABLE appointments IS 'Appointments with payment tracking and Stripe integration';
COMMENT ON TABLE session_notes IS 'Clinical session notes - HIPAA protected data';
COMMENT ON TABLE session_transcriptions IS 'AI transcription and analysis for Pro/Enterprise tiers';
COMMENT ON TABLE resources IS 'Shared resource library (PDFs, meditations) for client support';
COMMENT ON TABLE therapist_balances IS 'Platform Stripe balance tracking - commission earnings for Basic tier therapists';
COMMENT ON TABLE notifications_log IS 'Automated notification log (email + WhatsApp) for appointment reminders and payment tracking';

-- ============================================
-- VERIFICATION QUERY
-- ============================================
-- Run this to verify all tables and columns were created successfully
SELECT 
  table_name, 
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
  AND table_name IN ('users', 'clients', 'appointments', 'session_notes', 'session_transcriptions', 'resources', 'therapist_balances', 'notifications_log')
ORDER BY table_name;

-- Expected column counts (October 2025 - Notification System Update):
-- appointments: 24 columns (added last_reminder_sent, payment_reminder_count)
-- clients: 11 columns (added notification_preferences)
-- notifications_log: 11 columns (new table for automated notifications)
-- resources: 10 columns
-- session_notes: 9 columns
-- session_transcriptions: 13 columns
-- therapist_balances: 8 columns
-- users: 23 columns
