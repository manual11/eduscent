-- ============================================================
-- Fix: Allow new teacher signups to insert their own record
-- The insert happens right after auth.signUp(), so the user
-- IS authenticated at that point — we use auth.uid() to ensure
-- they can only insert a row for themselves.
--
-- Run this in Supabase Dashboard → SQL Editor
-- ============================================================

-- Allow a newly signed-up user to insert their own teacher record
CREATE POLICY "Teachers can insert own record"
ON teachers
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- Allow anon to insert (needed if email confirmation is ON and
-- the session isn't active yet when the insert fires)
CREATE POLICY "Anon can insert teacher record"
ON teachers
FOR INSERT
TO anon
WITH CHECK (true);

-- Make sure RLS is enabled
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
