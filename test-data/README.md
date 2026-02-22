# Test Data for Expense Dashboard

This directory contains test data for the Savings feature.

## 📁 Files

| File | Description |
|------|-------------|
| **IMPORT_GUIDE.md** | 📖 **START HERE** - Complete step-by-step import instructions |
| **savings_test_data.csv** | CSV file with 40 test records (ready for Supabase import) |
| **insert_savings_test_data.sql** | SQL script to insert all test data at once |
| **SAVINGS_TEST_README.md** | Detailed documentation of all test cases and scenarios |

## 🚀 Quick Start

### Fastest Method (3 steps):

1. Open Supabase SQL Editor
2. Copy/paste contents of `insert_savings_test_data.sql`
3. Click **Run** ✅

That's it! 40 test records will be added.

### Alternative Method (CSV Import):

1. Go to Supabase Table Editor → **savings** table
2. Click **Import data from CSV**
3. Upload `savings_test_data.csv`
4. Check "First row contains column names"
5. Click **Import** ✅

## 🔑 User ID

All test data uses:
```
4e14fd56-f0ca-4159-bf0c-54b0914c6df8
```

This matches the user_id from your existing `incomes_sample.csv` file.

## 📊 What You Get

**40 Savings Goals** covering:
- ✅ Various completion levels (0% to 105%)
- ✅ Small amounts (₹2,000) to large amounts (₹1 Crore)
- ✅ Past dates (to test Extend button)
- ✅ Future dates (short, medium, and long-term)
- ✅ Edge cases (long names, special characters, etc.)
- ✅ All UI scenarios (progress bars, modals, tables)

## 📖 Documentation

- **Quick import?** → Read **IMPORT_GUIDE.md**
- **Detailed test cases?** → Read **SAVINGS_TEST_README.md**
- **SQL method?** → Use **insert_savings_test_data.sql**
- **CSV method?** → Use **savings_test_data.csv**

## 🧪 After Import

Test these features:
1. Dashboard Savings widget (left sidebar)
2. Click widget → Modal with all savings
3. Navigate to `/dashboard/savings`
4. Contribute button (all rows)
5. Extend button (only on expired goals)
6. Progress bars (0% to 100%)
7. Sorting by target date

## 🧹 Clean Up

To delete all test data:
```sql
DELETE FROM savings 
WHERE user_id = '4e14fd56-f0ca-4159-bf0c-54b0914c6df8';
```

## 🆘 Need Help?

See **IMPORT_GUIDE.md** for:
- Step-by-step screenshots
- Troubleshooting tips
- Verification queries
- Different import methods
