-- ============================================
-- Migration: Add category_id and description to incomes table
-- File: 015_add_income_category_description.sql
-- Purpose: Enable categorization of income (e.g., "Debt Repayment")
-- Created: 2025-11-14
-- ============================================

-- Add category_id column to incomes table (TEXT type like expenses)
ALTER TABLE incomes
ADD COLUMN IF NOT EXISTS category_id TEXT;

-- Add description column to incomes table
ALTER TABLE incomes
ADD COLUMN IF NOT EXISTS description TEXT;

-- Add index for faster category queries
CREATE INDEX IF NOT EXISTS incomes_category_idx ON incomes(category_id);

-- Update comments
COMMENT ON COLUMN incomes.category_id IS 'Income category (e.g., Salary, Debt Repayment, Business)';
COMMENT ON COLUMN incomes.description IS 'Additional details about the income';

-- Migrate existing 'source' data to description if needed
-- (Optional: uncomment if you want to preserve source data)
-- UPDATE incomes 
-- SET description = source 
-- WHERE description IS NULL AND source IS NOT NULL;

-- ============================================
-- VERIFICATION
-- ============================================

-- Check incomes table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'incomes'
  AND column_name IN ('category_id', 'description', 'source')
ORDER BY column_name;

-- ============================================
-- SAMPLE DATA FOR TESTING
-- ============================================

-- Example: Insert a debt repayment income
-- INSERT INTO incomes (user_id, amount, category_id, occurred_on, description, is_recurring)
-- VALUES (
--   'YOUR_USER_ID',
--   5000.00,
--   'Debt Repayment',
--   CURRENT_DATE,
--   'Repayment from John Doe',
--   false
-- );

-- Example: Query debt repayments for current month
-- SELECT * FROM incomes
-- WHERE category_id = 'Debt Repayment'
--   AND occurred_on >= DATE_TRUNC('month', CURRENT_DATE)
--   AND occurred_on < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month';
