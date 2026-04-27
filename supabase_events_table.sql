-- ============================================================
-- Eduman: events table for activity tracking
-- Run in Supabase Dashboard → SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS events (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  role        TEXT NOT NULL,           -- 'school_admin' | 'teacher' | 'parent' | 'student'
  event_type  TEXT NOT NULL,           -- 'student_uploaded' | 'class_created' | etc.
  metadata    JSONB DEFAULT '{}',      -- { school_id, count, teacher_id, ... }
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast per-school queries
CREATE INDEX IF NOT EXISTS events_metadata_school_id
  ON events USING GIN (metadata);

CREATE INDEX IF NOT EXISTS events_created_at
  ON events (created_at DESC);

CREATE INDEX IF NOT EXISTS events_event_type
  ON events (event_type);

-- Enable RLS
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

-- Users can insert their own events
CREATE POLICY "Users insert own events"
ON events FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

-- School admins can read events for their school
CREATE POLICY "School admin reads school events"
ON events FOR SELECT TO authenticated
USING (
  (metadata->>'school_id') IN (
    SELECT s.id::text FROM schools s
    INNER JOIN school_admins sa ON sa.id = s.school_admin_id
    WHERE sa.user_id = auth.uid()
  )
  OR user_id = auth.uid()
);
