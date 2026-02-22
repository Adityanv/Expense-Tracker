# Expense and Income Pages - Setup Guide

## ✅ What's Been Implemented

### **1. Database Migration**
Created `/sql/008_add_recurring_support.sql` with:
- Added `is_recurring`, `recurring_day`, and `recurring_stopped_at` columns to both `expenses` and `incomes` tables
- These fields support automatic recurring entries for future months

### **2. Expense Page** (`/dashboard/expense`)
**Features:**
- ✅ Monthly refresh view - Select any month to view expenses for that period
- ✅ Category dropdown - Select from existing categories
- ✅ Recurring expense toggle - Mark expenses that repeat every month
- ✅ Table display showing all expenses with category, description, amount, and type
- ✅ Delete functionality
- ✅ Total expenses card showing month summary
- ✅ Circular (+) add button with modal form
- ✅ ESC key and backdrop click to close modal
- ✅ Consistent styling with other pages

**Form Fields:**
- Amount (₹)
- Category (dropdown from categories table)
- Description (optional)
- Date
- Recurring toggle

### **3. Income Page** (`/dashboard/income`)
**Features:**
- ✅ Setup screen when no income exists - Shows explanation and "Set Up Income" button
- ✅ Monthly refresh view - Select any month to view income for that period
- ✅ Income type dropdown - 13 predefined types (Salary, Freelance, Business, etc.)
- ✅ Recurring income toggle - Mark income that repeats every month
- ✅ Table display showing all income with source, amount, and type
- ✅ Delete functionality
- ✅ Total income card showing month summary
- ✅ Circular (+) add button with modal form
- ✅ ESC key and backdrop click to close modal
- ✅ Consistent styling with other pages

**Form Fields:**
- Amount (₹)
- Income Type (dropdown): Salary, Freelance, Business, Investment Returns, Dividends, Interest, Rental Income, Bonus, Commission, Gifts, Side Hustle, Pension, Other
- Date
- Recurring toggle

### **4. UI Components**
Created `/src/components/ui/switch.tsx` for the recurring toggle

---

## 🚀 Setup Instructions

### **Step 1: Install Required Package**

Run this command in your terminal:

```bash
npm install @radix-ui/react-switch
```

This package is required for the Switch (toggle) component used in both pages.

### **Step 2: Run Database Migration**

1. Open **Supabase Dashboard** → **SQL Editor**
2. Click **New Query**
3. Copy and paste the contents of `/sql/008_add_recurring_support.sql`
4. Click **Run**

This will add the recurring support fields to your existing `expenses` and `incomes` tables.

**What it adds:**
```sql
-- To expenses table:
is_recurring boolean DEFAULT false
recurring_day integer (1-31)
recurring_stopped_at timestamptz

-- To incomes table:
is_recurring boolean DEFAULT false
recurring_day integer (1-31)
recurring_stopped_at timestamptz
```

### **Step 3: Create Categories (For Expenses)**

Before using the Expense page, you need to create expense categories:

```sql
-- Example: Insert some default categories
INSERT INTO categories (user_id, name, color) VALUES
('YOUR_USER_ID', 'Food & Dining', '#FF6B6B'),
('YOUR_USER_ID', 'Transportation', '#4ECDC4'),
('YOUR_USER_ID', 'Shopping', '#45B7D1'),
('YOUR_USER_ID', 'Entertainment', '#FFA07A'),
('YOUR_USER_ID', 'Bills & Utilities', '#98D8C8'),
('YOUR_USER_ID', 'Healthcare', '#F7DC6F'),
('YOUR_USER_ID', 'Education', '#BB8FCE'),
('YOUR_USER_ID', 'Other', '#BDC3C7');
```

Replace `YOUR_USER_ID` with your actual user UUID from `auth.users`.

### **Step 4: Test the Pages**

**Test Expense Page:**
1. Navigate to `/dashboard/expense`
2. Click the circular (+) button
3. Fill in the form (requires category to be selected)
4. Toggle "Recurring Expense" to test
5. Submit and verify it appears in the table
6. Change the month selector to view different months
7. Delete an expense to test functionality

**Test Income Page:**
1. Navigate to `/dashboard/income`
2. If no income exists, you'll see the setup screen
3. Click "Set Up Income" button
4. Fill in the form with income type
5. Toggle "Recurring Income" to test
6. Submit and verify it appears in the table
7. Change the month selector to view different months
8. Delete an income to test functionality

---

## 📊 How It Works

### **Monthly Refresh Logic**

Both pages implement monthly refresh:
- Default to current month
- Use month picker to select any month
- Query database for records with `occurred_on` within selected month range
- Only display data for the selected month (recurring data NOT shown in current month until actual month arrives)

### **Recurring Entries**

When you mark an expense or income as recurring:
1. The `is_recurring` flag is set to `true`
2. The `recurring_day` is set to the day of the month (1-31)
3. In the future, a background job or manual process can auto-create entries for future months
4. The `recurring_stopped_at` field can be used to stop recurring entries

**Note:** The automatic creation of recurring entries for future months needs to be implemented as a cron job or background task. The current implementation saves the recurring data and displays the "Recurring" badge.

### **Database Schema**

**Expenses Table:**
```sql
- id (uuid)
- user_id (uuid) → references auth.users
- category_id (uuid) → references categories
- amount (numeric)
- description (text)
- occurred_on (date)
- is_recurring (boolean)
- recurring_day (integer)
- recurring_stopped_at (timestamptz)
- created_at (timestamptz)
```

**Incomes Table:**
```sql
- id (uuid)
- user_id (uuid) → references auth.users
- amount (numeric)
- source (text) - Income type/category
- occurred_on (date)
- is_recurring (boolean)
- recurring_day (integer)
- recurring_stopped_at (timestamptz)
- created_at (timestamptz)
```

---

## 🎨 Design & UX Features

### **Consistent Design:**
- Secondary color buttons (matches app theme)
- Blurred backdrop modals
- ESC key support
- Table with secondary/30 headers
- Hover effects on rows
- Responsive design
- Month selector at top
- Total summary card
- Empty states with helpful messages

### **Form Validation:**
- Required fields marked with *
- Number inputs with currency symbol (₹)
- Date picker for accurate dates
- Dropdown for categories/types (prevents typos)
- Loading states during submission
- Error messages displayed clearly

### **User Experience:**
- Setup screen for first-time income users
- Clear monthly navigation
- Visual distinction between recurring and one-time entries
- Delete confirmation prompt
- Real-time table updates after add/delete
- Consistent with other pages (Subscriptions, Debts, Savings)

---

## 🔄 Event System

Both pages dispatch events for dashboard integration:

```javascript
// After adding/deleting
window.dispatchEvent(new Event('expensesUpdated'));
window.dispatchEvent(new Event('incomesUpdated'));
```

This allows the dashboard to listen and update totals/widgets in real-time.

---

## 🐛 Troubleshooting

### **Issue: "No categories available" in Expense form**
**Solution:** Create categories first using the SQL query in Step 3 above.

### **Issue: Switch toggle not working**
**Solution:** Make sure you ran `npm install @radix-ui/react-switch`

### **Issue: Can't see expenses/income in table**
**Solution:** 
- Check you're viewing the correct month
- Verify data was inserted (check Supabase table editor)
- Check browser console for errors

### **Issue: Recurring entries not appearing next month**
**Solution:** The automatic recurring feature needs a cron job implementation. Currently, it only marks entries as recurring. You'll need to manually add entries for future months or implement a background job.

---

## 📝 Next Steps

### **To Implement Automatic Recurring:**

Create a serverless function or cron job that runs monthly:

```typescript
// Pseudo-code for automatic recurring
async function createRecurringEntries() {
  // Get all recurring expenses/incomes
  const recurring = await supabase
    .from('expenses')
    .select('*')
    .eq('is_recurring', true)
    .is('recurring_stopped_at', null);
  
  // For each recurring entry
  for (const entry of recurring) {
    // Check if entry exists for current month
    // If not, create it with occurred_on = current month + recurring_day
  }
}
```

This can be set up in:
- Supabase Edge Functions (serverless)
- Vercel Cron Jobs
- AWS Lambda with EventBridge
- Manual trigger from your backend

### **Dashboard Integration:**

Update the dashboard overview page to:
1. Listen for `expensesUpdated` and `incomesUpdated` events
2. Show expense total in the expense widget
3. Show income total in the income widget
4. Support the range toggle (This Month, Last Month, This Year)

---

## ✅ Summary

**Completed:**
- ✅ Expense page with monthly view, categories, recurring toggle
- ✅ Income page with setup screen, types, recurring toggle
- ✅ Database migration for recurring support
- ✅ Switch UI component
- ✅ Full CRUD operations (Create, Read, Delete)
- ✅ Consistent design and UX
- ✅ Event dispatching for dashboard updates

**To Install:**
1. Run: `npm install @radix-ui/react-switch`
2. Run the SQL migration (`/sql/008_add_recurring_support.sql`)
3. Create expense categories
4. Test both pages

**Optional Enhancements:**
- Implement automatic recurring entry creation (cron job)
- Add edit functionality for expenses/income
- Add filtering by category/source
- Add charts/visualizations
- Implement stop recurring button
- Add export functionality (CSV/PDF)

Both pages are now fully functional and ready to use! 🎉
