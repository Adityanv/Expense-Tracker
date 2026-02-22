-- Add cancelled_at column for soft delete functionality
-- This allows tracking when a subscription was cancelled while preserving payment history

DO $$
BEGIN
  -- Check if column doesn't exist before adding
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'subscriptions' 
    AND column_name = 'cancelled_at'
  ) THEN
    ALTER TABLE public.subscriptions 
    ADD COLUMN cancelled_at timestamptz NULL;
    
    -- Add index for better query performance when filtering active subscriptions
    CREATE INDEX IF NOT EXISTS idx_subscriptions_cancelled_at 
    ON public.subscriptions(cancelled_at) 
    WHERE cancelled_at IS NULL;
  END IF;
END $$;
