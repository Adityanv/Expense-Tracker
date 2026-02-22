-- ============================================
-- Migration: Change category_id from UUID to TEXT
-- File: 010_fix_category_to_text.sql
-- ============================================

-- Remove foreign key constraint if it exists
ALTER TABLE expenses
DROP CONSTRAINT IF EXISTS expenses_category_id_fkey;

-- Change category_id column type from UUID to TEXT
ALTER TABLE expenses
ALTER COLUMN category_id TYPE TEXT USING category_id::TEXT;

-- Make it nullable since we're not requiring it
ALTER TABLE expenses
ALTER COLUMN category_id DROP NOT NULL;

-- Update comment
COMMENT ON COLUMN expenses.category_id IS 'Category name (e.g., Food & Dining, Transportation)';

-- Verification query
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'expenses'
  AND column_name = 'category_id';
