-- Add subscription_type column to existing subscriptions table
-- This migration is for databases that already have the subscriptions table from 002_subscriptions.sql

DO $$
BEGIN
  -- Check if column doesn't exist before adding
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'subscriptions' 
    AND column_name = 'subscription_type'
  ) THEN
    ALTER TABLE public.subscriptions 
    ADD COLUMN subscription_type text NOT NULL DEFAULT 'Monthly' 
    CHECK (subscription_type IN ('Monthly', 'Yearly'));
  END IF;
END $$;
