-- ============================================================
-- RLS Policies for Teacher Access
-- Run these in your Supabase SQL Editor
-- ============================================================

-- 1. Teachers can read their own record
CREATE POLICY "Teachers read own record"
ON teachers
FOR SELECT
USING (user_id = auth.uid());

-- 2. Teachers can read classes assigned to them
CREATE POLICY "Teachers read assigned classes"
ON classes
FOR SELECT
USING (
  teacher_id IN (
    SELECT id FROM teachers WHERE user_id = auth.uid()
  )
);

-- 3. Teachers can read students in their school
CREATE POLICY "Teachers read school students"
ON students
FOR SELECT
USING (
  school_id IN (
    SELECT school_id FROM teachers WHERE user_id = auth.uid()
  )
);

-- 4. Teachers can read messages sent to them or by them
CREATE POLICY "Teachers read own messages"
ON messages
FOR SELECT
USING (
  sender_id = auth.uid()
  OR receiver_id = auth.uid()
);

-- 5. Teachers can insert messages
CREATE POLICY "Teachers insert messages"
ON messages
FOR INSERT
WITH CHECK (
  sender_id = auth.uid()
  AND sender_type = 'teacher'
);

-- 6. Teachers can read their school record
CREATE POLICY "Teachers read own school"
ON schools
FOR SELECT
USING (
  id IN (
    SELECT school_id FROM teachers WHERE user_id = auth.uid()
  )
);
