# Expense & Income Setup Guide

## 🔧 Fix Database Errors

The errors you're seeing are because the database tables don't have the `is_recurring` columns yet.

---

## 📋 Step 1: Run Migration SQL

### Open Supabase SQL Editor:
1. Go to your Supabase Dashboard
2. Click **SQL Editor** in the sidebar
3. Click **New Query**

### Copy and Run This SQL:

Open the file `/sql/009_add_recurring_fields.sql` and run it in Supabase.

**What it does:**
- Adds `is_recurring` column (boolean) to expenses and incomes
- Adds `recurring_day` column (integer 1-31) to expenses and incomes
- Adds `recurring_stopped_at` column (timestamp) to expenses and incomes

### Verify It Worked:

After running the migration, you should see output showing the new columns:

```
table_name | column_name         | data_type | is_nullable | column_default
-----------|---------------------|-----------|-------------|----------------
expenses   | is_recurring        | boolean   | YES         | false
expenses   | recurring_day       | integer   | YES         | NULL
expenses   | recurring_stopped_at| timestamp | YES         | NULL
incomes    | is_recurring        | boolean   | YES         | false
incomes    | recurring_day       | integer   | YES         | NULL
incomes    | recurring_stopped_at| timestamp | YES         | NULL
```

---

## 📁 Step 2: Import Test Data

### Option A: Using CSV Import in Supabase Table Editor

#### For Expenses:

1. Go to **Table Editor** in Supabase Dashboard
2. Select the **expenses** table
3. Click **Insert** → **Import data from CSV**
4. Upload `/fixtures/expenses_with_recurring.csv`
5. Map columns:
   - user_id → user_id
   - amount → amount
   - currency → currency
   - description → description
   - occurred_on → occurred_on
   - category_id → category_id
   - is_recurring → is_recurring
   - recurring_day → recurring_day
6. Click **Import**

#### For Incomes:

1. Select the **incomes** table
2. Click **Insert** → **Import data from CSV**
3. Upload `/fixtures/incomes_with_recurring.csv`
4. Map columns:
   - user_id → user_id
   - amount → amount
   - currency → currency
   - source → source
   - occurred_on → occurred_on
   - is_recurring → is_recurring
   - recurring_day → recurring_day
5. Click **Import**

---

## 🗂️ Schema Explanation

### Expenses Table

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| `id` | uuid | Auto-generated | `abc123...` |
| `user_id` | uuid | User who made expense | `4e14fd56...` |
| `amount` | numeric | Amount spent | `1200.50` |
| `currency` | text | Currency code | `INR` |
| `description` | text | What was it for | `Weekly groceries` |
| `occurred_on` | date | When it happened | `2025-11-01` |
| `category_id` | text | **Category name** | `Food & Dining` |
| `is_recurring` | boolean | Repeats monthly? | `true` / `false` |
| `recurring_day` | integer | Day of month (1-31) | `5` |
| `recurring_stopped_at` | timestamptz | When stopped (null = active) | null |
| `created_at` | timestamptz | Auto-generated | `2025-11-01...` |

**Important:** `category_id` stores the **category name as a string**, not a foreign key reference.

### Incomes Table

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| `id` | uuid | Auto-generated | `xyz789...` |
| `user_id` | uuid | User who received income | `4e14fd56...` |
| `amount` | numeric | Amount received | `52500.00` |
| `currency` | text | Currency code | `INR` |
| `source` | text | Income type/source | `Salary` |
| `occurred_on` | date | When received | `2025-11-01` |
| `is_recurring` | boolean | Repeats monthly? | `true` / `false` |
| `recurring_day` | integer | Day of month (1-31) | `1` |
| `recurring_stopped_at` | timestamptz | When stopped (null = active) | null |
| `created_at` | timestamptz | Auto-generated | `2025-11-01...` |

---

## 📊 Test Data Overview

### Expenses CSV (`expenses_with_recurring.csv`)

**40 expense records** covering:
- **Categories:**
  - Food & Dining
  - Transportation
  - Bills & Utilities (includes recurring: rent, electricity, phone, internet)
  - Shopping
  - Entertainment (includes recurring: Netflix, Spotify)
  - Fitness (includes recurring: gym membership)
  - Groceries
  - Healthcare
  - Travel
  - Education
  - Personal Care

- **Recurring Expenses (examples):**
  - Monthly rent: ₹13,000 on 5th
  - Electricity: ₹2,500 on 3rd
  - Phone bill: ₹560 on 10th
  - Netflix: ₹599 on 18th
  - Gym: ₹1,500 on 20th
  - Internet: ₹500 on 15th

- **Date Range:** January 2025 - November 2025

### Incomes CSV (`incomes_with_recurring.csv`)

**35 income records** covering:
- **Income Types:**
  - Salary (recurring monthly on 1st)
  - Freelance (one-time)
  - Rental Income (recurring on 10th)
  - Bonus (one-time)
  - Dividends (one-time)
  - Investment Returns (one-time)
  - Side Hustle (one-time)
  - Interest (one-time)
  - Commission (one-time)
  - Business (one-time)
  - Gifts (one-time)

- **Recurring Incomes:**
  - Salary: ₹52,500 on 1st every month
  - Rental Income: ₹5,000 on 10th every month

- **Date Range:** January 2025 - November 2025

---

## 🔍 Verification

### After importing, run these queries to verify:

#### Check Expenses:

```sql
-- Total expenses by category
SELECT 
  category_id as category,
  COUNT(*) as count,
  SUM(amount) as total
FROM expenses
WHERE user_id = '4e14fd56-f0ca-4159-bf0c-54b0914c6df8'
GROUP BY category_id
ORDER BY total DESC;

-- Recurring expenses
SELECT 
  category_id,
  description,
  amount,
  recurring_day
FROM expenses
WHERE user_id = '4e14fd56-f0ca-4159-bf0c-54b0914c6df8'
  AND is_recurring = true
ORDER BY recurring_day;
```

#### Check Incomes:

```sql
-- Total income by source
SELECT 
  source,
  COUNT(*) as count,
  SUM(amount) as total
FROM incomes
WHERE user_id = '4e14fd56-f0ca-4159-bf0c-54b0914c6df8'
GROUP BY source
ORDER BY total DESC;

-- Recurring incomes
SELECT 
  source,
  amount,
  recurring_day
FROM incomes
WHERE user_id = '4e14fd56-f0ca-4159-bf0c-54b0914c6df8'
  AND is_recurring = true
ORDER BY recurring_day;
```

---

## ✅ Test the Pages

### Expense Page:
1. Navigate to `/dashboard/expense`
2. You should see November 2025 expenses
3. Click month dropdown - see available months
4. Click **Add** button
5. Fill form:
   - Amount: 500
   - Category: Select any (e.g., "Food & Dining")
   - Description: Test expense
   - Check "Recurring Expense" or "One-time Expense"
6. Submit
7. Should appear in table immediately
8. See "Recurring" or "One-time" badge in Type column

### Income Page:
1. Navigate to `/dashboard/income`
2. You should see November 2025 incomes
3. Click month dropdown - see available months
4. Click **Add** button
5. Fill form:
   - Amount: 5000
   - Income Type: Select (e.g., "Freelance")
   - Check "Recurring Income" or "One-time Income"
6. Submit
7. Should appear in table immediately
8. See "Recurring" or "One-time" badge in Type column

---

## 🎯 Key Points

### Category Storage
- **Expenses:** `category_id` column stores the **category name** as a string (not a foreign key)
- **Incomes:** `source` column stores the **income type** as a string

### Recurring Logic
- `is_recurring = true` → Entry repeats monthly
- `recurring_day` → Which day of month (1-31)
- `recurring_stopped_at` → When it was stopped (null = still active)

### Auto Current Date
- Forms don't ask for date
- Automatically use today's date when adding

### Month Filtering
- Only shows months with existing data + current month
- No future months selectable

---

## 🐛 Troubleshooting

### Error: "Could not find the 'is_recurring' column"
**Fix:** Run the migration SQL (`/sql/009_add_recurring_fields.sql`)

### Error: "Database insert error: {}"
**Fix:** Check that all required columns exist in the table

### No data showing in table
**Fix:** 
- Check you're viewing the correct month
- Verify data was imported (check Supabase Table Editor)
- Run verification queries above

### Category shows as "Uncategorized"
**Fix:** Make sure `category_id` column has the category name as a string

---

## 📝 Next Steps (Optional)

### Implement Auto-Recurring
To automatically create recurring entries each month, you can:

1. Create a Supabase Edge Function or cron job
2. Run monthly to find `is_recurring = true` entries
3. Create new entries for the current month if they don't exist
4. Use `recurring_day` to set the correct date

**Example logic:**
```javascript
// For each recurring expense/income:
// 1. Check if entry exists for current month
// 2. If not, create it with occurred_on = current_month + recurring_day
// 3. Check if recurring_stopped_at is set (if yes, don't create)
```

---

## 🎉 You're Ready!

After completing these steps:
- ✅ Database has recurring support columns
- ✅ Test data is loaded
- ✅ Pages work without errors
- ✅ Can add/view/delete expenses and incomes
- ✅ Recurring toggles are visible and functional

Both pages should now work perfectly! 🚀
