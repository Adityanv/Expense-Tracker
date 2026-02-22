# Complete Setup Instructions - Fix All Errors

## 🎯 The Problem

You're getting this error when importing expenses:
```
ERROR: 22P02: invalid input syntax for type uuid: "Food & Dining"
```

**Why?** The `category_id` column is defined as UUID in the database, but we're storing category names as text (like "Food & Dining").

---

## ✅ Solution - Run These Migrations in Order

### Step 1: Run Migration #1 - Add Recurring Fields

1. Open **Supabase Dashboard** → **SQL Editor**
2. Click **New Query**
3. Copy and paste from: `/sql/009_add_recurring_fields.sql`
4. Click **Run**

### Step 2: Run Migration #2 - Fix Category Column Type

1. Still in **SQL Editor**
2. Click **New Query**
3. Copy and paste from: `/sql/010_fix_category_to_text.sql`
4. Click **Run**

This changes `category_id` from UUID to TEXT so we can store category names directly.

---

## 📊 Import Test Data

### For Expenses:

1. Go to **Table Editor** → Select `expenses` table
2. Click **Insert** → **Import data from CSV**
3. Upload: `/fixtures/expenses_with_recurring.csv`
4. **Map columns carefully:**
   - user_id → user_id
   - amount → amount
   - currency → currency
   - description → description
   - occurred_on → occurred_on
   - category_id → category_id
   - is_recurring → is_recurring
   - recurring_day → recurring_day
5. Click **Import**

### For Incomes:

1. Select `incomes` table
2. Click **Insert** → **Import data from CSV**
3. Upload: `/fixtures/incomes_with_recurring.csv`
4. **Map columns:**
   - user_id → user_id
   - amount → amount
   - currency → currency
   - source → source
   - occurred_on → occurred_on
   - is_recurring → is_recurring
   - recurring_day → recurring_day
5. Click **Import**

---

## 🔍 Verify Migrations Worked

Run this in SQL Editor:

```sql
-- Check that category_id is now TEXT
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'expenses'
  AND column_name IN ('category_id', 'is_recurring', 'recurring_day');
```

**Expected output:**
```
category_id    | text    | YES
is_recurring   | boolean | YES
recurring_day  | integer | YES
```

---

## 📋 Migration Summary

### Migration 009: Add Recurring Fields
Adds to both `expenses` and `incomes`:
- `is_recurring` (boolean, default false)
- `recurring_day` (integer, nullable)
- `recurring_stopped_at` (timestamptz, nullable)

### Migration 010: Fix Category to Text
Changes `expenses.category_id`:
- FROM: UUID (foreign key to categories table)
- TO: TEXT (stores category name directly)
- Removes foreign key constraint
- Makes it nullable

---

## ✨ After Setup

Both pages will work:
- ✅ No UUID errors
- ✅ Category names stored as text
- ✅ Recurring checkboxes work
- ✅ Can import test data
- ✅ Can add new expenses/incomes

---

## 🐛 If You Still Get Errors

### Error: "column does not exist"
**Fix:** Run migration 009 again

### Error: "invalid input syntax for type uuid"
**Fix:** Run migration 010 to change column type to TEXT

### Error: "foreign key constraint"
**Fix:** Migration 010 removes this automatically

### Data import fails after migrations
**Fix:** 
1. Clear any partial imports from the table
2. Run both migrations fresh
3. Try import again

---

## 📁 Files to Use

**Migrations (run in order):**
1. `/sql/009_add_recurring_fields.sql`
2. `/sql/010_fix_category_to_text.sql`

**Test Data:**
- `/fixtures/expenses_with_recurring.csv` (40 records)
- `/fixtures/incomes_with_recurring.csv` (35 records)

---

## 🎉 That's It!

After running both migrations and importing the data, everything should work perfectly!

Test by:
1. Going to `/dashboard/expense`
2. Click Add button
3. Select a category from dropdown
4. Submit
5. Should work without errors! 🚀
