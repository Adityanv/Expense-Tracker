# How to Import Savings Test Data into Supabase

This guide provides step-by-step instructions to import the savings test data into your Supabase database.

## ✅ Prerequisites

- Supabase project is set up
- `savings` table exists (run `/sql/007_savings.sql` first if not)
- You have access to Supabase Dashboard

---

## 🎯 Method 1: Using SQL Script (Recommended - Easiest!)

This is the **fastest and most reliable** method.

### Steps:

1. **Open Supabase SQL Editor**
   - Go to your Supabase project dashboard
   - Click on **SQL Editor** in the left sidebar
   - Click **New Query**

2. **Open the SQL File**
   - Open `/test-data/insert_savings_test_data.sql` in your code editor
   - Copy all contents (Ctrl+A, Ctrl+C or Cmd+A, Cmd+C)

3. **Paste and Run**
   - Paste the SQL into Supabase SQL Editor
   - Click **Run** button (or press Ctrl+Enter / Cmd+Enter)

4. **Verify Success**
   - You should see: `Successfully inserted 40 test savings records`
   - The verification query will run automatically showing all inserted data
   - Check the table for expected statuses (EXPIRED, IN PROGRESS, COMPLETE, etc.)

### ✅ Expected Output:
```
Successfully inserted 40 test savings records for user 4e14fd56-f0ca-4159-bf0c-54b0914c6df8

goal_name                  | target_amount | current_amount | completion_pct | target_date | status
--------------------------|---------------|----------------|----------------|-------------|------------------
Expired Target - Past Date | 100000        | 45000          | 45.0          | 2024-12-31  | EXPIRED - Should show Extend
Expired With Low Progress  | 200000        | 20000          | 10.0          | 2025-01-31  | EXPIRED - Should show Extend
...
(40 rows)
```

### 🔧 If You Need a Different User ID:

1. Find your actual user_id:
```sql
SELECT id, email FROM auth.users;
```

2. In the SQL file, change line 20:
```sql
v_user_id uuid := 'YOUR_ACTUAL_USER_ID_HERE';
```

3. Also update line 101 and 106 with the same ID

---

## 📊 Method 2: Using CSV Import

Supabase supports importing CSV files directly through the Table Editor.

### Steps:

1. **Open Supabase Table Editor**
   - Go to your Supabase project dashboard
   - Click **Table Editor** in left sidebar
   - Find and click on the **savings** table

2. **Start CSV Import**
   - Click the **Import data from CSV** button (usually at top right)
   - Or click the three dots menu → **Import data from CSV**

3. **Upload CSV File**
   - Click **Choose file** or drag and drop
   - Select `/test-data/savings_test_data.csv`
   - Click **Open**

4. **Configure Import Settings**
   - **First row contains column names**: ✅ Check this box
   - **Column mapping**: Verify columns match:
     - `user_id` → `user_id`
     - `goal_name` → `goal_name`
     - `target_amount` → `target_amount`
     - `current_amount` → `current_amount`
     - `target_date` → `target_date`

5. **Import Data**
   - Click **Import** or **Confirm**
   - Wait for the import to complete
   - You should see 40 rows added

6. **Verify Import**
   - Refresh the table view
   - You should see 40 new savings records
   - Check a few rows to ensure data looks correct

### ⚠️ CSV Import Notes:

- The CSV already has the correct user_id: `4e14fd56-f0ca-4159-bf0c-54b0914c6df8`
- This matches the user_id from your existing `incomes_sample.csv`
- If you need a different user_id, edit the CSV file first:
  1. Open `savings_test_data.csv` in a text editor
  2. Find and replace all instances of the user_id
  3. Save the file
  4. Then import

---

## 🔍 Verify Data After Import

Run this query in SQL Editor to check everything imported correctly:

```sql
SELECT 
  goal_name,
  target_amount,
  current_amount,
  ROUND((current_amount::numeric / target_amount::numeric * 100), 1) as completion_pct,
  target_date,
  CASE 
    WHEN target_date < CURRENT_DATE AND current_amount < target_amount THEN 'EXPIRED'
    WHEN current_amount >= target_amount THEN 'COMPLETE'
    WHEN current_amount = 0 THEN 'NOT STARTED'
    ELSE 'IN PROGRESS'
  END as status
FROM savings
WHERE user_id = '4e14fd56-f0ca-4159-bf0c-54b0914c6df8'
ORDER BY target_date ASC;
```

### ✅ You should see:
- **40 rows** total
- **2 EXPIRED** entries (should show Extend button in UI)
- **1 COMPLETE** entry (100% progress)
- **1 NOT STARTED** entry (0% progress)
- Various **IN PROGRESS** entries with different percentages

---

## 🧪 Test the UI

After importing, test these scenarios in your application:

### Dashboard Widget (Left Sidebar)
1. Go to `/dashboard`
2. Check the **Savings** widget on the left
3. Should show **first 3 savings** (sorted by target date)
4. Should show **"+37 more"** text at bottom
5. Each saving should have:
   - Goal name
   - Progress bar (with correct fill)
   - Percentage (0% to 105%)
   - Amount text (₹current / ₹target)

### Click Widget → Modal Opens
1. Click anywhere on the Savings widget
2. Modal should open with blurred background
3. Should show **all 40 savings** in a table
4. Table should have proper column widths
5. Progress bars should render correctly
6. Click X or ESC to close

### Savings Page (/dashboard/savings)
1. Navigate to Savings page
2. Should see all 40 goals in table
3. **Contribute button** should appear on every row
4. **Extend button** should appear only on 2 expired goals:
   - "Expired Target - Past Date" (2024-12-31)
   - "Expired With Low Progress" (2025-01-31)

### Test Contribute Feature
1. Click **Contribute** on any saving
2. Modal should open showing:
   - Goal name
   - Current progress
   - Amount input field
3. Enter an amount (e.g., 1000)
4. Click **Contribute**
5. Progress bar should update
6. Dashboard should reflect new amount

### Test Extend Feature
1. Find a saving with **Extend** button
2. Click **Extend**
3. Modal should open with:
   - Current target date
   - Year dropdown
   - Month dropdown
4. Select a future month/year
5. Click **Extend**
6. Target date should update
7. **Extend button should disappear** if date is now in future

---

## 🧹 Clean Up Test Data

When you're done testing, delete all test data:

```sql
DELETE FROM savings 
WHERE user_id = '4e14fd56-f0ca-4159-bf0c-54b0914c6df8';
```

Or delete specific test cases:
```sql
DELETE FROM savings 
WHERE user_id = '4e14fd56-f0ca-4159-bf0c-54b0914c6df8'
AND goal_name LIKE 'Expired%';
```

---

## 🆘 Troubleshooting

### Issue: "permission denied for table savings"
**Solution**: Make sure RLS policies are set up correctly. Run `/sql/007_savings.sql` again.

### Issue: "foreign key violation"
**Solution**: The user_id doesn't exist in `auth.users`. Either:
1. Create a user with that UUID, or
2. Change the user_id in the CSV/SQL to match an existing user

### Issue: CSV import shows no data
**Solution**: 
1. Check the CSV has proper headers
2. Ensure "First row contains column names" is checked
3. Verify column names match exactly

### Issue: Extend button doesn't show
**Solution**: Make sure the target_date is in the past AND current_amount < target_amount

### Issue: Progress bar doesn't show
**Solution**: Check that `current_amount` and `target_amount` are numbers, not strings

---

## 📋 Quick Reference

| File | Purpose |
|------|---------|
| `savings_test_data.csv` | Raw CSV data for import |
| `insert_savings_test_data.sql` | SQL script with all test data |
| `SAVINGS_TEST_README.md` | Detailed documentation of test cases |
| `IMPORT_GUIDE.md` | This file - import instructions |

**User ID**: `4e14fd56-f0ca-4159-bf0c-54b0914c6df8` (matches `incomes_sample.csv`)

**Total Records**: 40 savings goals

**Table Name**: `savings`

**Required Columns**: `user_id`, `goal_name`, `target_amount`, `current_amount`, `target_date`
