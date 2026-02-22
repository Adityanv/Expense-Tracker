-- Add start_date column to track when subscription began
-- This helps calculate subscription totals accurately from the start date

DO $$
BEGIN
  -- Check if column doesn't exist before adding
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'subscriptions' 
    AND column_name = 'start_date'
  ) THEN
    ALTER TABLE public.subscriptions 
    ADD COLUMN start_date date NOT NULL DEFAULT CURRENT_DATE;
  END IF;
END $$;
