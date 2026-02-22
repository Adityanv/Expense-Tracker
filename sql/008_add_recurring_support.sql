-- Add recurring support to expenses and incomes tables
-- This allows users to mark entries as recurring which will auto-create entries for future months

-- Add recurring fields to expenses table
ALTER TABLE public.expenses 
ADD COLUMN IF NOT EXISTS is_recurring boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS recurring_day integer CHECK (recurring_day >= 1 AND recurring_day <= 31),
ADD COLUMN IF NOT EXISTS recurring_stopped_at timestamptz;

-- Add recurring fields to incomes table  
ALTER TABLE public.incomes
ADD COLUMN IF NOT EXISTS is_recurring boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS recurring_day integer CHECK (recurring_day >= 1 AND recurring_day <= 31),
ADD COLUMN IF NOT EXISTS recurring_stopped_at timestamptz;

-- Add comments
COMMENT ON COLUMN public.expenses.is_recurring IS 'Whether this expense repeats every month';
COMMENT ON COLUMN public.expenses.recurring_day IS 'Day of month when recurring expense occurs (1-31)';
COMMENT ON COLUMN public.expenses.recurring_stopped_at IS 'When user stopped the recurring expense';

COMMENT ON COLUMN public.incomes.is_recurring IS 'Whether this income repeats every month';
COMMENT ON COLUMN public.incomes.recurring_day IS 'Day of month when recurring income occurs (1-31)';
COMMENT ON COLUMN public.incomes.recurring_stopped_at IS 'When user stopped the recurring income';
