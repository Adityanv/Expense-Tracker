-- ============================================
-- Migration: Amount-based Allocation System
-- File: 016_amount_based_allocation.sql
-- Purpose: Transform from percentage-based to amount-based allocation
-- Created: 2025-11-14
-- ============================================

-- ============================================================================
-- STEP 1: Add amount-based columns to budget_allocations
-- ============================================================================

-- Add amount columns for each category
ALTER TABLE budget_allocations
ADD COLUMN IF NOT EXISTS savings_amount NUMERIC(12, 2) DEFAULT 0 CHECK (savings_amount >= 0),
ADD COLUMN IF NOT EXISTS investments_amount NUMERIC(12, 2) DEFAULT 0 CHECK (investments_amount >= 0),
ADD COLUMN IF NOT EXISTS debts_amount NUMERIC(12, 2) DEFAULT 0 CHECK (debts_amount >= 0),
ADD COLUMN IF NOT EXISTS expenses_amount NUMERIC(12, 2) DEFAULT 0 CHECK (expenses_amount >= 0);

-- Add percentage for expenses (backward compatibility)
ALTER TABLE budget_allocations
ADD COLUMN IF NOT EXISTS expenses_percentage NUMERIC(5, 2) DEFAULT 0 CHECK (expenses_percentage >= 0 AND expenses_percentage <= 100);

-- Drop old constraint
ALTER TABLE budget_allocations
DROP CONSTRAINT IF EXISTS total_percentage_check;

-- Add new constraint including expenses
ALTER TABLE budget_allocations
ADD CONSTRAINT total_percentage_check CHECK (
  savings_percentage + investments_percentage + debts_percentage + expenses_percentage + unallocated_percentage = 100
);

-- ============================================================================
-- STEP 2: Update allocation_usage table to include 'expenses' category
-- ============================================================================

-- Drop old constraint
ALTER TABLE allocation_usage
DROP CONSTRAINT IF EXISTS allocation_usage_category_check;

-- Add new constraint with expenses
ALTER TABLE allocation_usage
ADD CONSTRAINT allocation_usage_category_check CHECK (
  category IN ('savings', 'investments', 'debts', 'expenses')
);

-- ============================================================================
-- STEP 3: Update allocation_returns table to include 'expenses' category
-- ============================================================================

-- Drop old constraint
ALTER TABLE allocation_returns
DROP CONSTRAINT IF EXISTS allocation_returns_category_check;

-- Add new constraint with expenses
ALTER TABLE allocation_returns
ADD CONSTRAINT allocation_returns_category_check CHECK (
  category IN ('savings', 'investments', 'debts', 'expenses')
);

-- ============================================================================
-- STEP 4: Add helpful comments
-- ============================================================================

COMMENT ON COLUMN budget_allocations.savings_amount IS 'Fixed amount allocated to savings (in currency units)';
COMMENT ON COLUMN budget_allocations.investments_amount IS 'Fixed amount allocated to investments (in currency units)';
COMMENT ON COLUMN budget_allocations.debts_amount IS 'Fixed amount allocated to debts (in currency units)';
COMMENT ON COLUMN budget_allocations.expenses_amount IS 'Fixed amount allocated to expenses (in currency units)';
COMMENT ON COLUMN budget_allocations.expenses_percentage IS 'Percentage of available funds allocated to expenses (0-100)';

-- ============================================================================
-- STEP 5: Create helper view for allocation summary
-- ============================================================================

CREATE OR REPLACE VIEW allocation_summary AS
SELECT 
  ba.user_id,
  ba.savings_amount,
  ba.investments_amount,
  ba.debts_amount,
  ba.expenses_amount,
  ba.savings_percentage,
  ba.investments_percentage,
  ba.debts_percentage,
  ba.expenses_percentage,
  ba.unallocated_percentage,
  COALESCE(SUM(CASE WHEN au.category = 'savings' AND au.transaction_type = 'allocate' THEN au.amount ELSE 0 END), 0) as savings_used,
  COALESCE(SUM(CASE WHEN au.category = 'investments' AND au.transaction_type = 'allocate' THEN au.amount ELSE 0 END), 0) as investments_used,
  COALESCE(SUM(CASE WHEN au.category = 'debts' AND au.transaction_type = 'allocate' THEN au.amount ELSE 0 END), 0) as debts_used,
  COALESCE(SUM(CASE WHEN au.category = 'expenses' AND au.transaction_type = 'allocate' THEN au.amount ELSE 0 END), 0) as expenses_used,
  ba.savings_amount - COALESCE(SUM(CASE WHEN au.category = 'savings' AND au.transaction_type = 'allocate' THEN au.amount ELSE 0 END), 0) as savings_remaining,
  ba.investments_amount - COALESCE(SUM(CASE WHEN au.category = 'investments' AND au.transaction_type = 'allocate' THEN au.amount ELSE 0 END), 0) as investments_remaining,
  ba.debts_amount - COALESCE(SUM(CASE WHEN au.category = 'debts' AND au.transaction_type = 'allocate' THEN au.amount ELSE 0 END), 0) as debts_remaining,
  ba.expenses_amount - COALESCE(SUM(CASE WHEN au.category = 'expenses' AND au.transaction_type = 'allocate' THEN au.amount ELSE 0 END), 0) as expenses_remaining
FROM budget_allocations ba
LEFT JOIN allocation_usage au ON ba.user_id = au.user_id
GROUP BY ba.user_id, ba.savings_amount, ba.investments_amount, ba.debts_amount, ba.expenses_amount,
         ba.savings_percentage, ba.investments_percentage, ba.debts_percentage, ba.expenses_percentage, ba.unallocated_percentage;

COMMENT ON VIEW allocation_summary IS 'Shows allocation amounts, used amounts, and remaining amounts per category';

-- ============================================================================
-- STEP 6: Migration helper function (optional)
-- ============================================================================

-- Function to convert existing percentage-based allocations to amounts
-- Run this manually after migration if needed
CREATE OR REPLACE FUNCTION migrate_percentages_to_amounts(available_balance NUMERIC)
RETURNS void AS $$
BEGIN
  UPDATE budget_allocations
  SET 
    savings_amount = (available_balance * savings_percentage / 100),
    investments_amount = (available_balance * investments_percentage / 100),
    debts_amount = (available_balance * debts_percentage / 100),
    expenses_amount = (available_balance * expenses_percentage / 100)
  WHERE 
    savings_amount = 0 
    AND investments_amount = 0 
    AND debts_amount = 0 
    AND expenses_amount = 0
    AND (savings_percentage > 0 OR investments_percentage > 0 OR debts_percentage > 0 OR expenses_percentage > 0);
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION migrate_percentages_to_amounts IS 'Helper function to convert percentage allocations to amounts. Pass current available balance as parameter.';

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Check budget_allocations structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'budget_allocations'
  AND column_name LIKE '%amount%' OR column_name LIKE '%percentage%'
ORDER BY column_name;

-- Check constraints
SELECT 
  constraint_name,
  constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'budget_allocations'
ORDER BY constraint_name;

-- ============================================================================
-- USAGE NOTES
-- ============================================================================

/*
NEW ALLOCATION FLOW:

1. User sees available balance (e.g., ₹50,000)
2. User allocates specific amounts:
   - Savings: ₹10,000
   - Investments: ₹15,000
   - Debts: ₹5,000
   - Expenses: ₹15,000
   Total Allocated: ₹45,000
   Remaining: ₹5,000

3. When user uses allocated funds:
   - Insert into allocation_usage table
   - Track: user_id, category, amount, reference_table, reference_id

4. Dashboard shows:
   - Total Available: ₹50,000
   - Total Allocated: ₹45,000
   - Total Used: ₹20,000 (example)
   - Truly Available: ₹30,000 (₹50k - ₹20k)

EXAMPLE QUERIES:

-- Get user's allocations with usage
SELECT * FROM allocation_summary WHERE user_id = 'user-uuid';

-- Insert allocation usage when saving ₹5,000
INSERT INTO allocation_usage (user_id, category, amount, reference_table, reference_id, transaction_type, notes)
VALUES ('user-uuid', 'savings', 5000, 'savings', 'saving-uuid', 'allocate', 'Contributed to vacation fund');

-- Check remaining allocation for savings
SELECT savings_remaining FROM allocation_summary WHERE user_id = 'user-uuid';
*/
