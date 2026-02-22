-- ============================================
-- Migration: Create budget allocation system
-- File: 012_budget_allocations.sql
-- ============================================

-- Create budget_allocations table to store user's allocation percentages
CREATE TABLE IF NOT EXISTS budget_allocations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  savings_percentage NUMERIC(5, 2) DEFAULT 0 CHECK (savings_percentage >= 0 AND savings_percentage <= 100),
  investments_percentage NUMERIC(5, 2) DEFAULT 0 CHECK (investments_percentage >= 0 AND investments_percentage <= 100),
  debts_percentage NUMERIC(5, 2) DEFAULT 0 CHECK (debts_percentage >= 0 AND debts_percentage <= 100),
  unallocated_percentage NUMERIC(5, 2) DEFAULT 100 CHECK (unallocated_percentage >= 0 AND unallocated_percentage <= 100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT total_percentage_check CHECK (
    savings_percentage + investments_percentage + debts_percentage + unallocated_percentage = 100
  )
);

-- Create allocation_usage table to track how much has been used from each allocation
CREATE TABLE IF NOT EXISTS allocation_usage (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('savings', 'investments', 'debts')),
  amount NUMERIC(12, 2) NOT NULL,
  reference_table TEXT NOT NULL,
  reference_id UUID NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('allocate', 'return')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT
);

-- Create allocation_returns table to track returned/unused funds
CREATE TABLE IF NOT EXISTS allocation_returns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('savings', 'investments', 'debts')),
  amount NUMERIC(12, 2) NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_budget_allocations_user_id 
ON budget_allocations(user_id);

CREATE INDEX IF NOT EXISTS idx_allocation_usage_user_id 
ON allocation_usage(user_id);

CREATE INDEX IF NOT EXISTS idx_allocation_usage_category 
ON allocation_usage(category);

CREATE INDEX IF NOT EXISTS idx_allocation_returns_user_id 
ON allocation_returns(user_id);

-- Enable RLS
ALTER TABLE budget_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE allocation_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE allocation_returns ENABLE ROW LEVEL SECURITY;

-- RLS Policies for budget_allocations
CREATE POLICY "Users can view their own allocations"
ON budget_allocations
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own allocations"
ON budget_allocations
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own allocations"
ON budget_allocations
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own allocations"
ON budget_allocations
FOR DELETE
USING (auth.uid() = user_id);

-- RLS Policies for allocation_usage
CREATE POLICY "Users can view their own allocation usage"
ON allocation_usage
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own allocation usage"
ON allocation_usage
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own allocation usage"
ON allocation_usage
FOR DELETE
USING (auth.uid() = user_id);

-- RLS Policies for allocation_returns
CREATE POLICY "Users can view their own allocation returns"
ON allocation_returns
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own allocation returns"
ON allocation_returns
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Add comments
COMMENT ON TABLE budget_allocations IS 'Stores user budget allocation percentages for savings, investments, and debts';
COMMENT ON COLUMN budget_allocations.savings_percentage IS 'Percentage of available funds allocated to savings (0-100)';
COMMENT ON COLUMN budget_allocations.investments_percentage IS 'Percentage of available funds allocated to investments (0-100)';
COMMENT ON COLUMN budget_allocations.debts_percentage IS 'Percentage of available funds allocated to debts (0-100)';
COMMENT ON COLUMN budget_allocations.unallocated_percentage IS 'Percentage of available funds remaining unallocated (0-100)';

COMMENT ON TABLE allocation_usage IS 'Tracks how allocated funds are used across different categories';
COMMENT ON COLUMN allocation_usage.category IS 'Category where funds were used (savings, investments, debts)';
COMMENT ON COLUMN allocation_usage.reference_table IS 'Table name where the transaction occurred';
COMMENT ON COLUMN allocation_usage.reference_id IS 'ID of the transaction in the reference table';
COMMENT ON COLUMN allocation_usage.transaction_type IS 'Type of transaction (allocate = spend, return = refund)';

COMMENT ON TABLE allocation_returns IS 'Tracks funds returned to available when not fully used in allocated category';

-- Create function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_budget_allocations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-updating updated_at
CREATE TRIGGER budget_allocations_updated_at
BEFORE UPDATE ON budget_allocations
FOR EACH ROW
EXECUTE FUNCTION update_budget_allocations_updated_at();

-- Verification query
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name IN ('budget_allocations', 'allocation_usage', 'allocation_returns')
ORDER BY table_name, ordinal_position;
