-- ============================================
-- FIX CASCADE DELETE CONSTRAINTS FOR CLIENTS
-- ============================================
-- Run this in Supabase SQL Editor to fix client deletion
-- This removes and recreates foreign key constraints with CASCADE delete

-- Step 1: Drop existing foreign key constraints
ALTER TABLE appointments 
DROP CONSTRAINT IF EXISTS appointments_client_id_clients_id_fk;

ALTER TABLE session_notes 
DROP CONSTRAINT IF EXISTS session_notes_client_id_clients_id_fk;

ALTER TABLE session_transcriptions 
DROP CONSTRAINT IF EXISTS session_transcriptions_client_id_clients_id_fk;

-- Step 2: Recreate constraints with CASCADE delete
ALTER TABLE appointments 
ADD CONSTRAINT appointments_client_id_clients_id_fk 
FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE;

ALTER TABLE session_notes 
ADD CONSTRAINT session_notes_client_id_clients_id_fk 
FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE;

ALTER TABLE session_transcriptions 
ADD CONSTRAINT session_transcriptions_client_id_clients_id_fk 
FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE;

-- Verify the constraints
SELECT 
    tc.table_name, 
    tc.constraint_name,
    rc.update_rule,
    rc.delete_rule
FROM information_schema.table_constraints tc
JOIN information_schema.referential_constraints rc 
    ON tc.constraint_name = rc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
    AND rc.delete_rule = 'CASCADE';
