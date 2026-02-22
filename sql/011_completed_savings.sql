-- ============================================
-- Migration: Create completed_savings table
-- File: 011_completed_savings.sql
-- ============================================

-- Create completed_savings table to track accomplished saving goals
CREATE TABLE IF NOT EXISTS completed_savings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_name TEXT NOT NULL,
  saved_amount NUMERIC(12, 2) NOT NULL CHECK (saved_amount > 0),
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  original_target_amount NUMERIC(12, 2) NOT NULL,
  original_target_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_completed_savings_user_id 
ON completed_savings(user_id);

CREATE INDEX IF NOT EXISTS idx_completed_savings_completed_at 
ON completed_savings(completed_at DESC);

-- Enable RLS
ALTER TABLE completed_savings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own completed savings"
ON completed_savings
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own completed savings"
ON completed_savings
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own completed savings"
ON completed_savings
FOR DELETE
USING (auth.uid() = user_id);

-- Add comments
COMMENT ON TABLE completed_savings IS 'Tracks completed saving goals for historical record and total saved calculation';
COMMENT ON COLUMN completed_savings.goal_name IS 'Name of the completed goal';
COMMENT ON COLUMN completed_savings.saved_amount IS 'Final amount that was saved';
COMMENT ON COLUMN completed_savings.completed_at IS 'When the goal was marked as complete';
COMMENT ON COLUMN completed_savings.original_target_amount IS 'Original target amount for reference';
COMMENT ON COLUMN completed_savings.original_target_date IS 'Original target date for reference';

-- Verification query
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'completed_savings'
ORDER BY ordinal_position;
