-- ============================================================
-- Create subjects table
-- Run in Supabase Dashboard → SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS subjects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prevent duplicate subject names per school
CREATE UNIQUE INDEX IF NOT EXISTS subjects_school_name_unique
  ON subjects (school_id, lower(name));

-- Enable RLS
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;

-- School admin can do everything with their school's subjects
CREATE POLICY "School admin manages subjects"
ON subjects FOR ALL TO authenticated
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

-- Teachers can read subjects in their school
CREATE POLICY "Teachers read school subjects"
ON subjects FOR SELECT TO authenticated
USING (
  school_id IN (
    SELECT school_id FROM teachers WHERE user_id = auth.uid()
  )
);
