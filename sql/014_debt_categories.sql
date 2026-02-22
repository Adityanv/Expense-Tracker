Re-- Migration: Add Debt Categories for Income/Expense Tracking
-- Purpose: Create "Debt Repayment" income category and "Debt" expense category
-- Created: 2025-11-14

-- ============================================================================
-- NOTE: This migration assumes category_id is a TEXT field in incomes/expenses
-- If your schema uses a categories table with UUIDs, this approach won't work
-- and you'll need to insert into the categories table instead
-- ============================================================================

-- For TEXT-based category_id (most common approach):
-- No migration needed - categories are stored as text strings directly

-- ============================================================================
-- VERIFICATION: Check if incomes/expenses use TEXT or UUID for category_id
-- ============================================================================

-- Check incomes table structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'incomes'
  AND column_name = 'category_id';

-- Check expenses table structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'expenses'
  AND column_name = 'category_id';

-- ============================================================================
-- If category_id is TEXT: Categories are stored as strings directly ✅
-- If category_id is UUID: Need to check if categories table exists
-- ============================================================================

-- Check if categories table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_name = 'categories'
);

-- ============================================================================
-- OPTION 1: If categories table exists (UUID-based approach)
-- ============================================================================

-- Insert Debt Repayment category for incomes (if categories table exists)
-- INSERT INTO categories (name, type) 
-- VALUES ('Debt Repayment', 'income')
-- ON CONFLICT (name, type) DO NOTHING;

-- Insert Debt category for expenses (if categories table exists)
-- INSERT INTO categories (name, type) 
-- VALUES ('Debt', 'expense')
-- ON CONFLICT (name, type) DO NOTHING;

-- ============================================================================
-- OPTION 2: If category_id is TEXT (direct string approach)
-- ============================================================================

-- No action needed - text values can be inserted directly
-- The application code already uses:
--   - 'Debt Repayment' for income entries
--   - 'Debt' for expense entries

-- ============================================================================
-- NOTES FOR REFERENCE
-- ============================================================================

-- When creating income entry for debt received:
-- INSERT INTO incomes (user_id, amount, category_id, occurred_on, description)
-- VALUES (user_id, amount, 'Debt Repayment', today, 'Repayment from [Person]');

-- When creating expense entry for debt paid:
-- INSERT INTO expenses (user_id, amount, category_id, occurred_on, description)
-- VALUES (user_id, amount, 'Debt', today, 'Payment to [Person]');

-- ============================================================================
-- TESTING QUERIES
-- ============================================================================

-- Test query: Check if any debt repayment incomes exist
-- SELECT * FROM incomes 
-- WHERE category_id = 'Debt Repayment' 
-- LIMIT 5;

-- Test query: Check if any debt payment expenses exist
-- SELECT * FROM expenses 
-- WHERE category_id = 'Debt' 
-- LIMIT 5;

-- ============================================================================
-- CONCLUSION
-- ============================================================================

-- This migration file is informational since the actual category setup
-- depends on your database schema. Run the verification queries above
-- to determine which approach to use.
