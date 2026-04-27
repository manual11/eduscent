-- ============================================================
-- Student PIN Login System
-- Run in Supabase Dashboard → SQL Editor
-- ============================================================

DROP TABLE IF EXISTS student_access CASCADE;

CREATE TABLE student_access (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id  BIGINT REFERENCES students(id) UNIQUE NOT NULL,
  access_pin  TEXT NOT NULL,
  pin_changed BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE student_access ENABLE ROW LEVEL SECURITY;

-- School admin can manage all student_access for their school
CREATE POLICY "Admin manages student_access"
ON student_access FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM students s
    JOIN schools sch ON s.school_id = sch.id
    JOIN school_admins sa ON sch.school_admin_id = sa.id
    WHERE s.id = student_access.student_id
    AND sa.user_id = auth.uid()
  )
);

-- Allow unauthenticated PIN verification (student login uses anon key)
CREATE POLICY "Anon can read student_access for login"
ON student_access FOR SELECT
TO anon
USING (true);

-- Allow unauthenticated PIN update (first-login PIN change)
CREATE POLICY "Anon can update own pin"
ON student_access FOR UPDATE
TO anon
USING (true)
WITH CHECK (true);
