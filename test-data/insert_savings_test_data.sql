-- ============================================
-- SAVINGS TEST DATA - INSERT SCRIPT
-- ============================================
-- This script inserts comprehensive test data for the Savings feature
-- 
-- BEFORE RUNNING:
-- 1. Find your user_id by running:
--    SELECT id, email FROM auth.users;
-- 
-- 2. Replace 'YOUR_USER_ID_HERE' below with your actual UUID
-- 
-- 3. Run this entire script in Supabase SQL Editor
-- ============================================

-- Your user_id (Default: 4e14fd56-f0ca-4159-bf0c-54b0914c6df8)
-- This matches the user_id from incomes_sample.csv
-- Change if you need a different user
DO $$
DECLARE
  v_user_id uuid := '4e14fd56-f0ca-4159-bf0c-54b0914c6df8'; -- ← CHANGE THIS IF NEEDED!
BEGIN

  -- Insert all test data
  INSERT INTO savings (user_id, goal_name, target_amount, current_amount, target_date) VALUES
  
  -- Normal Cases
  (v_user_id, 'Emergency Fund', 100000, 25000, '2026-03-31'),
  (v_user_id, 'New Car', 500000, 450000, '2026-06-30'),
  (v_user_id, 'Dream Vacation to Europe', 200000, 195000, '2026-09-30'),
  (v_user_id, 'Wedding Fund', 800000, 800000, '2026-12-31'),
  (v_user_id, 'House Down Payment', 2000000, 2100000, '2027-03-31'),
  
  -- Edge Cases - Just Started
  (v_user_id, 'Laptop Upgrade', 80000, 0, '2026-02-28'),
  (v_user_id, '1% Started', 300000, 3000, '2026-09-15'),
  (v_user_id, 'Camera Equipment', 180000, 18000, '2026-07-31'),
  
  -- Edge Cases - Small Amounts
  (v_user_id, 'Small Emergency', 5000, 2500, '2026-01-31'),
  (v_user_id, 'Birthday Gift', 2000, 500, '2026-01-15'),
  (v_user_id, 'Art & Painting Supplies', 15000, 7500, '2026-02-15'),
  
  -- Edge Cases - Large Amounts
  (v_user_id, 'Retirement Corpus', 10000000, 1000000, '2035-12-31'),
  (v_user_id, 'Children Education Fund', 5000000, 500000, '2030-06-30'),
  (v_user_id, 'Study Abroad Fund', 1500000, 225000, '2028-09-30'),
  (v_user_id, 'Business Startup Fund', 1200000, 360000, '2028-03-31'),
  
  -- Edge Cases - Various Progress Levels
  (v_user_id, 'Medical Procedures', 350000, 87500, '2026-04-30'),
  (v_user_id, 'Family Trip to Kashmir', 150000, 60000, '2026-08-31'),
  (v_user_id, 'Home Renovation', 450000, 180000, '2027-01-31'),
  (v_user_id, 'Bike Purchase', 120000, 84000, '2026-05-31'),
  (v_user_id, 'Smartphone', 50000, 35000, '2026-02-28'),
  (v_user_id, 'Furniture for Home', 250000, 125000, '2026-10-31'),
  (v_user_id, 'Investment Seed Money', 300000, 150000, '2027-02-28'),
  (v_user_id, 'Parents Anniversary Gift', 75000, 15000, '2026-03-15'),
  (v_user_id, 'Debt Clearance', 400000, 360000, '2026-03-31'),
  (v_user_id, 'Debt Free Journey', 600000, 540000, '2026-02-28'),
  (v_user_id, 'Pet Adoption & Care', 25000, 12500, '2026-03-31'),
  (v_user_id, 'Fitness Equipment', 35000, 24500, '2026-01-31'),
  (v_user_id, 'Music Instrument', 85000, 25500, '2026-06-30'),
  (v_user_id, 'Festival Shopping Fund', 45000, 33750, '2026-10-15'),
  (v_user_id, 'Gold Jewellery Purchase', 350000, 105000, '2027-04-30'),
  (v_user_id, 'Stocks Investment Capital', 250000, 62500, '2026-12-15'),
  
  -- Edge Cases - Exact Percentages
  (v_user_id, 'Minimum Progress', 1000000, 1000, '2027-12-31'),
  (v_user_id, 'Exact Half Progress', 60000, 30000, '2026-06-15'),
  (v_user_id, 'Three Quarters Done', 120000, 90000, '2026-05-15'),
  (v_user_id, 'One Quarter Done', 80000, 20000, '2026-07-15'),
  (v_user_id, '99% Complete', 200000, 198000, '2026-08-15'),
  
  -- Edge Cases - Past Dates (Should show Extend button)
  (v_user_id, 'Expired Target - Past Date', 100000, 45000, '2024-12-31'),
  (v_user_id, 'Expired With Low Progress', 200000, 20000, '2025-01-31'),
  (v_user_id, 'Next Month Target', 80000, 72000, '2025-12-31'),
  
  -- Edge Cases - UI Testing
  (v_user_id, 'Very Long Goal Name That Tests The UI Truncation Feature In The Table', 100000, 50000, '2026-11-30'),
  (v_user_id, 'Goal with Special Chars!@#$%', 50000, 10000, '2026-04-15');

  RAISE NOTICE 'Successfully inserted 40 test savings records for user %', v_user_id;

END $$;

-- Verify the data was inserted
SELECT 
  goal_name,
  target_amount,
  current_amount,
  ROUND((current_amount::numeric / target_amount::numeric * 100), 1) as completion_pct,
  target_date,
  CASE 
    WHEN target_date < CURRENT_DATE AND current_amount < target_amount THEN 'EXPIRED - Should show Extend'
    WHEN current_amount >= target_amount THEN 'COMPLETE'
    WHEN current_amount = 0 THEN 'NOT STARTED'
    ELSE 'IN PROGRESS'
  END as status
FROM savings
WHERE user_id = '4e14fd56-f0ca-4159-bf0c-54b0914c6df8'
ORDER BY target_date ASC;

-- ============================================
-- To delete all test data later:
-- DELETE FROM savings WHERE user_id = '4e14fd56-f0ca-4159-bf0c-54b0914c6df8';
-- ============================================
