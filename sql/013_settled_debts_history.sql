-- Migration: Settled Debts History
-- Purpose: Track settled debts even after deletion, showing breakdown until next month
-- Created: 2025-11-13

-- ============================================================================
-- TABLE: settled_debts_history
-- ============================================================================
-- Stores history of settled debts to maintain allocation breakdown visibility
-- even after debt entries are removed. Records auto-expire on 1st of next month.

CREATE TABLE IF NOT EXISTS settled_debts_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Debt information
  person_name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  description TEXT,
  
  -- Dates
  settled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  settlement_month DATE NOT NULL, -- First day of the month when settled (e.g., 2025-11-01)
  
  -- Original debt reference (nullable since debt might be deleted)
  original_debt_id UUID,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Index for fast user queries
CREATE INDEX idx_settled_debts_history_user_id 
ON settled_debts_history(user_id);

-- Index for settlement month filtering
CREATE INDEX idx_settled_debts_history_settlement_month 
ON settled_debts_history(user_id, settlement_month);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS
ALTER TABLE settled_debts_history ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own settled debt history
CREATE POLICY "Users can view their own settled debt history"
ON settled_debts_history
FOR SELECT
USING (auth.uid() = user_id);

-- Policy: Users can insert their own settled debt history
CREATE POLICY "Users can insert their own settled debt history"
ON settled_debts_history
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy: Users can delete their own settled debt history
CREATE POLICY "Users can delete their own settled debt history"
ON settled_debts_history
FOR DELETE
USING (auth.uid() = user_id);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_settled_debts_history_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_settled_debts_history_updated_at_trigger
BEFORE UPDATE ON settled_debts_history
FOR EACH ROW
EXECUTE FUNCTION update_settled_debts_history_updated_at();

-- ============================================================================
-- HELPER FUNCTION: Clean old history
-- ============================================================================
-- Removes settled debt history from previous months
-- Run this on the 1st of each month (can be automated with pg_cron)

CREATE OR REPLACE FUNCTION clean_old_settled_debts_history()
RETURNS void AS $$
BEGIN
  DELETE FROM settled_debts_history
  WHERE settlement_month < DATE_TRUNC('month', CURRENT_DATE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE settled_debts_history IS 
'Stores history of settled debts to maintain allocation breakdown visibility even after debt entries are removed';

COMMENT ON COLUMN settled_debts_history.settlement_month IS 
'First day of the month when debt was settled (e.g., 2025-11-01). Used for filtering current month records';

COMMENT ON COLUMN settled_debts_history.original_debt_id IS 
'Reference to original debt entry. Nullable because debt might be deleted while history persists';

COMMENT ON FUNCTION clean_old_settled_debts_history IS 
'Removes settled debt history from previous months. Should be run on 1st of each month';

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Verify table structure
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'settled_debts_history'
ORDER BY ordinal_position;

-- Verify indexes
SELECT 
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'settled_debts_history';

-- Verify RLS policies
SELECT 
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'settled_debts_history';
