-- ============================================================
-- Fix: Add missing 'email' column to the teachers table
-- Run this in your Supabase Dashboard → SQL Editor
-- ============================================================

ALTER TABLE teachers
ADD COLUMN IF NOT EXISTS email TEXT;

-- Optional: backfill email from auth.users for existing records
-- (requires service role key or running as postgres superuser)
-- UPDATE teachers t
-- SET email = u.email
-- FROM auth.users u
-- WHERE t.user_id = u.id
-- AND t.email IS NULL;
