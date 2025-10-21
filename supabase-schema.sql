-- ============================================
-- PSYQUI - Complete Database Schema for Supabase
-- ============================================
-- Run this script in Supabase SQL Editor whenever you update the dev database schema
-- This ensures production (Supabase) stays in sync with development (Replit PostgreSQL)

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
  
  -- Invitation system fields
  invitation_token TEXT,
  invitation_status TEXT DEFAULT 'pending',
  invitation_expires_at TIMESTAMP,
  
  -- Subscription/tier fields
  subscription_tier TEXT DEFAULT 'free',
  subscription_status TEXT DEFAULT 'trial',
  billing_date TEXT,
  trial_ends_at TIMESTAMP,
  
  -- Stripe integration fields (per-therapist)
  stripe_secret_key TEXT,
  stripe_publishable_key TEXT,
  
  -- Password reset fields
  reset_password_token TEXT,
  reset_password_expires TIMESTAMP,
  
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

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
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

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
  
  -- Payment tracking fields
  payment_status TEXT NOT NULL DEFAULT 'Pendiente',
  payment_method TEXT,
  session_price INTEGER DEFAULT 0,
  amount_paid INTEGER DEFAULT 0,
  payment_date TEXT,
  payment_notes TEXT,
  
  -- Stripe integration fields
  stripe_payment_link TEXT,
  stripe_payment_id TEXT,
  stripe_paid_at TIMESTAMP
);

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

-- ============================================
-- COMMENTS (Documentation)
-- ============================================
COMMENT ON TABLE users IS 'Therapist and admin user accounts with subscription management';
COMMENT ON TABLE clients IS 'Client information - isolated by therapist_id for multi-tenancy';
COMMENT ON TABLE appointments IS 'Appointments with payment tracking and Stripe integration';
COMMENT ON TABLE session_notes IS 'Clinical session notes - HIPAA protected data';
COMMENT ON TABLE session_transcriptions IS 'AI transcription and analysis for Pro/Enterprise tiers';
COMMENT ON TABLE resources IS 'Shared resource library (PDFs, meditations) for client support';

-- ============================================
-- VERIFICATION QUERY
-- ============================================
-- Run this to verify all tables were created successfully
SELECT 
  table_name, 
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
  AND table_name IN ('users', 'clients', 'appointments', 'session_notes', 'session_transcriptions', 'resources')
ORDER BY table_name;
