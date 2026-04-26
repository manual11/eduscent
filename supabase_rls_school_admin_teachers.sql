-- ============================================================
-- Fix: School admin can read teachers belonging to their school
-- Run this in Supabase Dashboard → SQL Editor
-- ============================================================

-- School admins can read all teachers in their school
CREATE POLICY "School admin reads own school teachers"
ON teachers
FOR SELECT
TO authenticated
USING (
  school_id IN (
    SELECT s.id FROM schools s
    INNER JOIN school_admins sa ON sa.id = s.school_admin_id
    WHERE sa.user_id = auth.uid()
  )
);

-- School admins can update teacher status (approve/reject)
CREATE POLICY "School admin updates own school teachers"
ON teachers
FOR UPDATE
TO authenticated
USING (
  school_id IN (
    SELECT s.id FROM schools s
    INNER JOIN school_admins sa ON sa.id = s.school_admin_id
    WHERE sa.user_id = auth.uid()
  )
)
WITH CHECK (
  school_id IN (
    SELECT s.id FROM schools s
    INNER JOIN school_admins sa ON sa.id = s.school_admin_id
    WHERE sa.user_id = auth.uid()
  )
);
