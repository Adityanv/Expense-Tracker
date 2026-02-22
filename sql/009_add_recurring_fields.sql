-- ============================================
-- Migration: Add recurring support to expenses and incomes
-- File: 009_add_recurring_fields.sql
-- ============================================

-- Add recurring fields to expenses table
ALTER TABLE expenses
ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS recurring_day INTEGER,
ADD COLUMN IF NOT EXISTS recurring_stopped_at TIMESTAMPTZ;

-- Add recurring fields to incomes table
ALTER TABLE incomes
ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS recurring_day INTEGER,
ADD COLUMN IF NOT EXISTS recurring_stopped_at TIMESTAMPTZ;

-- Add comments for documentation
COMMENT ON COLUMN expenses.is_recurring IS 'Whether this expense repeats monthly';
COMMENT ON COLUMN expenses.recurring_day IS 'Day of month (1-31) when expense recurs';
COMMENT ON COLUMN expenses.recurring_stopped_at IS 'When recurring was stopped (null = still active)';

COMMENT ON COLUMN incomes.is_recurring IS 'Whether this income repeats monthly';
COMMENT ON COLUMN incomes.recurring_day IS 'Day of month (1-31) when income recurs';
COMMENT ON COLUMN incomes.recurring_stopped_at IS 'When recurring was stopped (null = still active)';

-- Verification query
SELECT 
  'expenses' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'expenses'
  AND column_name IN ('is_recurring', 'recurring_day', 'recurring_stopped_at')

UNION ALL

SELECT 
  'incomes' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'incomes'
  AND column_name IN ('is_recurring', 'recurring_day', 'recurring_stopped_at')
ORDER BY table_name, column_name;
