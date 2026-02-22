# Savings Test Data

## Overview
This CSV file contains comprehensive test data for the Savings feature to test both normal operations and edge cases.

## How to Import Test Data

**User ID**: This test data uses `4e14fd56-f0ca-4159-bf0c-54b0914c6df8` (same as `incomes_sample.csv`)

### Option 1: Direct SQL Insert (Recommended - Easiest!)
1. Open your Supabase SQL Editor
2. Open `/test-data/insert_savings_test_data.sql`
3. Copy and paste the entire file
4. Click **Run** - Done! ✅

The user_id is already set to match your existing test data. If you need a different user:
- Change line 20: `v_user_id uuid := 'YOUR_ACTUAL_USER_ID';`
- Also update lines 101 and 106

**Alternative manual insert:**

```sql
-- Get your user_id first
SELECT id FROM auth.users WHERE email = 'your-email@example.com';

-- Then insert test data (replace the user_id below)
INSERT INTO savings (user_id, goal_name, target_amount, current_amount, target_date) VALUES
('YOUR_USER_ID', 'Emergency Fund', 100000, 25000, '2026-03-31'),
('YOUR_USER_ID', 'New Car', 500000, 450000, '2026-06-30'),
('YOUR_USER_ID', 'Dream Vacation to Europe', 200000, 195000, '2026-09-30'),
('YOUR_USER_ID', 'Wedding Fund', 800000, 800000, '2026-12-31'),
('YOUR_USER_ID', 'House Down Payment', 2000000, 2100000, '2027-03-31'),
('YOUR_USER_ID', 'Laptop Upgrade', 80000, 0, '2026-02-28'),
('YOUR_USER_ID', 'Small Emergency', 5000, 2500, '2026-01-31'),
('YOUR_USER_ID', 'Retirement Corpus', 10000000, 1000000, '2035-12-31'),
('YOUR_USER_ID', 'Birthday Gift', 2000, 500, '2026-01-15'),
('YOUR_USER_ID', 'Medical Procedures', 350000, 87500, '2026-04-30'),
('YOUR_USER_ID', 'Family Trip to Kashmir', 150000, 60000, '2026-08-31'),
('YOUR_USER_ID', 'Home Renovation', 450000, 180000, '2027-01-31'),
('YOUR_USER_ID', 'Children Education Fund', 5000000, 500000, '2030-06-30'),
('YOUR_USER_ID', 'Bike Purchase', 120000, 84000, '2026-05-31'),
('YOUR_USER_ID', 'Smartphone', 50000, 35000, '2026-02-28'),
('YOUR_USER_ID', 'Camera Equipment', 180000, 18000, '2026-07-31'),
('YOUR_USER_ID', 'Furniture for Home', 250000, 125000, '2026-10-31'),
('YOUR_USER_ID', 'Investment Seed Money', 300000, 150000, '2027-02-28'),
('YOUR_USER_ID', 'Parents Anniversary Gift', 75000, 15000, '2026-03-15'),
('YOUR_USER_ID', 'Study Abroad Fund', 1500000, 225000, '2028-09-30'),
('YOUR_USER_ID', 'Very Long Goal Name That Tests The UI Truncation Feature', 100000, 50000, '2026-11-30'),
('YOUR_USER_ID', 'Goal with Special Chars!@#', 50000, 10000, '2026-04-15'),
('YOUR_USER_ID', 'Debt Clearance', 400000, 360000, '2026-03-31'),
('YOUR_USER_ID', 'Expired Target - Past Date', 100000, 45000, '2024-12-31'),
('YOUR_USER_ID', 'Expired With Low Progress', 200000, 20000, '2025-01-31'),
('YOUR_USER_ID', 'Next Month Target', 80000, 72000, '2025-12-31'),
('YOUR_USER_ID', 'Minimum Progress', 1000000, 1000, '2027-12-31'),
('YOUR_USER_ID', 'Exact Half Progress', 60000, 30000, '2026-06-15'),
('YOUR_USER_ID', 'Three Quarters Done', 120000, 90000, '2026-05-15'),
('YOUR_USER_ID', 'One Quarter Done', 80000, 20000, '2026-07-15'),
('YOUR_USER_ID', '99% Complete', 200000, 198000, '2026-08-15'),
('YOUR_USER_ID', '1% Started', 300000, 3000, '2026-09-15'),
('YOUR_USER_ID', 'Festival Shopping Fund', 45000, 33750, '2026-10-15'),
('YOUR_USER_ID', 'Gold Jewellery Purchase', 350000, 105000, '2027-04-30'),
('YOUR_USER_ID', 'Stocks Investment Capital', 250000, 62500, '2026-12-15'),
('YOUR_USER_ID', 'Business Startup Fund', 1200000, 360000, '2028-03-31'),
('YOUR_USER_ID', 'Debt Free Journey', 600000, 540000, '2026-02-28'),
('YOUR_USER_ID', 'Pet Adoption & Care', 25000, 12500, '2026-03-31'),
('YOUR_USER_ID', 'Fitness Equipment', 35000, 24500, '2026-01-31'),
('YOUR_USER_ID', 'Art & Painting Supplies', 15000, 7500, '2026-02-15'),
('YOUR_USER_ID', 'Music Instrument', 85000, 25500, '2026-06-30');
```

### Option 2: CSV Import via Supabase Table Editor
1. Go to Supabase Dashboard → **Table Editor**
2. Click on **savings** table
3. Click **Import data from CSV**
4. Upload `/test-data/savings_test_data.csv`
5. Check "First row contains column names"
6. Click **Import** - Done! ✅

The CSV file already has the correct user_id.

### Option 3: Manual Entry via Application
Add savings manually through the UI to test the full flow.

---

**📖 For detailed step-by-step instructions, see `/test-data/IMPORT_GUIDE.md`**

## Test Cases Covered

### Normal Cases
1. **Emergency Fund** - Standard 25% progress
2. **Medical Procedures** - Normal 25% progress with healthcare theme
3. **Family Trip to Kashmir** - Vacation savings at 40%
4. **Bike Purchase** - Good progress at 70%
5. **Furniture for Home** - Exactly 50% halfway point

### Edge Cases - Completion Levels

#### Just Started (0-10%)
- **Laptop Upgrade** - 0% (no contributions yet)
- **Minimum Progress** - 0.1% (₹1,000 of ₹10L)
- **1% Started** - Exactly 1%
- **Camera Equipment** - 10% early stage

#### Low Progress (10-30%)
- **Children Education Fund** - 10% long-term
- **Study Abroad Fund** - 15%
- **Parents Anniversary Gift** - 20%
- **One Quarter Done** - Exactly 25%
- **Gold Jewellery Purchase** - 30%

#### Mid Progress (40-60%)
- **Home Renovation** - 40%
- **Small Emergency** - 50%
- **Exact Half Progress** - Exactly 50%

#### High Progress (70-90%)
- **Smartphone** - 70%
- **Fitness Equipment** - 70%
- **Three Quarters Done** - Exactly 75%
- **New Car** - 90%
- **Debt Free Journey** - 90%
- **Debt Clearance** - 90%

#### Near Complete (95-99%)
- **Dream Vacation to Europe** - 97.5%
- **99% Complete** - 99% (₹198,000 of ₹200,000)

#### Complete (100%)
- **Wedding Fund** - Exactly 100% complete

#### Over-contributed (>100%)
- **House Down Payment** - 105% (contributed more than target)

### Edge Cases - Amounts

#### Very Small Amounts
- **Birthday Gift** - ₹2,000 target
- **Art & Painting Supplies** - ₹15,000 target

#### Small Amounts  
- **Small Emergency** - ₹5,000 target
- **Pet Adoption & Care** - ₹25,000 target

#### Large Amounts
- **Retirement Corpus** - ₹1 Crore target
- **House Down Payment** - ₹20 Lakh target
- **Children Education Fund** - ₹50 Lakh target

#### Very Large Amounts
- **Retirement Corpus** - ₹1 Crore (testing 10M+ amounts)

### Edge Cases - Dates

#### Past Dates (Testing Extend Button)
- **Expired Target - Past Date** - Target was Dec 2024
- **Expired With Low Progress** - Target was Jan 2025
- These should show the **Extend** button since target date has passed

#### Near Future
- **Next Month Target** - Due Dec 2025 (testing urgency)
- **Birthday Gift** - Due Jan 2026

#### Medium Term
- **Emergency Fund** - Mar 2026
- **Smartphone** - Feb 2026
- Various goals in 2026-2027 range

#### Long Term
- **Children Education Fund** - 2030
- **Retirement Corpus** - 2035

### Edge Cases - UI/UX

#### Text Truncation
- **Very Long Goal Name That Tests The UI Truncation Feature** - Tests table column width handling

#### Special Characters
- **Goal with Special Chars!@#** - Tests special character handling

#### Progress Bar Display
- **0%** - Tests empty progress bar
- **1%** - Tests minimal visible progress
- **50%** - Tests half-filled bar
- **99%** - Tests nearly full bar
- **100%** - Tests completely filled bar
- **105%** - Tests overflow handling (should cap at 100%)

### Dashboard Widget Testing
The first 3 savings (sorted by target_date ascending) should appear in the left sidebar:
1. Should show up to 3 items
2. "+X more" should appear if > 3 savings exist
3. Progress bars should render correctly even with 0%
4. Large percentages should not break layout

## Features to Test

### Main Table
- [ ] All savings display correctly
- [ ] Progress bars render at correct widths
- [ ] Percentages calculate correctly
- [ ] Amounts format with commas
- [ ] Target dates format as "Mon YYYY"
- [ ] Very long names truncate properly
- [ ] Special characters display correctly

### Contribute Button
- [ ] All rows have Contribute button
- [ ] Modal opens with correct saving details
- [ ] Can add any amount (including decimals)
- [ ] Progress updates after contribution
- [ ] Can contribute beyond 100%

### Extend Button
- [ ] Only shows for past-date savings with < 100%
- [ ] Modal shows current target date
- [ ] Can select future month/year only
- [ ] Target date updates correctly

### Progress Calculations
- [ ] 0% shows empty bar
- [ ] 1-99% shows partial bar
- [ ] 100% shows full bar
- [ ] >100% caps at 100% visually
- [ ] Percentage displays correctly

### Dashboard Widget
- [ ] Shows max 3 savings
- [ ] "+X more" appears correctly
- [ ] Click opens modal with all savings
- [ ] Modal table has same features
- [ ] "No savings yet" when empty

### Sorting
- [ ] Table sorted by target_date (earliest first)
- [ ] Past dates appear at top

### Empty States
- [ ] "No savings planned" message when empty
- [ ] Add button visible
- [ ] Modal form works correctly

## Clean Up Test Data

```sql
-- Delete all test savings for your user
DELETE FROM savings WHERE user_id = 'YOUR_USER_ID';
```

## Expected Results

After importing, you should see:
- **40 total savings goals**
- **2 goals with Extend button** (past dates)
- Progress bars from **0% to 105%**
- Various completion states
- Mix of short and long-term goals
- **Dashboard shows 3** earliest date goals
