-- ============================================================
-- Fix: Allow unauthenticated student login to look up students
-- The student login flow runs as anon (no auth session yet)
-- ============================================================

-- Allow anon to look up a student by UPI + school_id (for login step 2)
CREATE POLICY "Anon can look up student by UPI"
ON students
FOR SELECT
TO anon
USING (true);

-- Allow anon to read student_access for PIN verification (login step 3)
-- (This may already exist from supabase_student_access.sql — safe to re-run)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'student_access'
    AND policyname = 'Anon can read student_access for login'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "Anon can read student_access for login"
      ON student_access FOR SELECT TO anon USING (true)
    $policy$;
  END IF;
END $$;
