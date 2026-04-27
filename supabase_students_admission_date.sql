-- Optional: add admission_date column to students table
-- Only run this if you want to track when students were admitted

ALTER TABLE students
ADD COLUMN IF NOT EXISTS admission_date DATE DEFAULT CURRENT_DATE;
