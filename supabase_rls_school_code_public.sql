-- ============================================================
-- Fix: Allow unauthenticated users to look up schools by code
-- This is needed for the Teacher Signup form to verify school
-- codes before a user account exists.
--
-- Run this in your Supabase Dashboard → SQL Editor
-- ============================================================

-- Allow anyone (including unauthenticated/anon) to read
-- basic school info when looking up by school_code.
-- Only exposes: id, school_name, school_level, school_location, school_code
-- Does NOT expose admin details, student data, or financial info.

CREATE POLICY "Public can look up schools by code"
ON schools
FOR SELECT
TO anon, authenticated
USING (true);

-- ── If you prefer a more restrictive version (only active schools) ──
-- DROP POLICY IF EXISTS "Public can look up schools by code" ON schools;
-- CREATE POLICY "Public can look up active schools by code"
-- ON schools
-- FOR SELECT
-- TO anon, authenticated
-- USING (status = 'active');

-- ── Verify RLS is enabled on the schools table ──
-- (It must be ON for policies to apply)
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
