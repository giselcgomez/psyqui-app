-- =====================================================
-- Psyqui Database Migration for Supabase Production
-- Date: October 24, 2025
-- Description: Add notification tracking fields to appointments table
--              for PgBoss job queue integration
-- =====================================================

-- Add notification tracking columns to appointments table
-- These columns track when reminders are sent to avoid duplicates

ALTER TABLE appointments
ADD COLUMN IF NOT EXISTS last_reminder_sent TIMESTAMP,
ADD COLUMN IF NOT EXISTS payment_reminder_count INTEGER DEFAULT 0;

-- Add helpful comment to the columns
COMMENT ON COLUMN appointments.last_reminder_sent IS 'Timestamp of the last reminder sent (any type) for this appointment';
COMMENT ON COLUMN appointments.payment_reminder_count IS 'Count of payment reminders sent (max 2: 24hrs + 1week after appointment)';

-- =====================================================
-- PgBoss Schema Creation (Automatic)
-- =====================================================
-- NOTE: PgBoss will automatically create its own schema and tables
-- when the application starts for the first time. No manual action needed.
--
-- PgBoss will create schema: pgboss
-- With tables: job, version, schedule, subscription, archive
-- =====================================================

-- Verify the migration was successful
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'appointments'
  AND column_name IN ('last_reminder_sent', 'payment_reminder_count')
ORDER BY column_name;

-- Expected output:
-- column_name              | data_type              | is_nullable | column_default
-- -------------------------+------------------------+-------------+----------------
-- last_reminder_sent       | timestamp without time zone | YES         | NULL
-- payment_reminder_count   | integer                | YES         | 0
