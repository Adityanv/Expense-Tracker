# Budget Allocation System - Quick Start Guide

## 🚀 Setup in 3 Steps

### Step 1: Run Database Migration (1 minute)

1. Open **Supabase Dashboard** → **SQL Editor**
2. Click **New Query**
3. Copy and paste from: `/sql/012_budget_allocations.sql`
4. Click **Run**

**✅ Done!** Three tables created:
- `budget_allocations` - Your allocation preferences
- `allocation_usage` - Spending tracking (future use)
- `allocation_returns` - Returned funds history

---

### Step 2: Set Your Budget Allocation (2 minutes)

1. **Navigate** to `/dashboard/available`
2. **Click** "Set Allocation" button
3. **Enter percentages:**
   - Example: Savings 30%, Investments 20%, Debts 40%
   - Unallocated auto-calculates (10% in this case)
4. **Click** "Save Allocation"

**✅ Done!** Your budget is allocated!

---

### Step 3: Test It Out (3 minutes)

1. **Add a test income:** Go to Income page, add ₹10,000
2. **Go to** `/dashboard/available`
   - See your available balance: ₹10,000
   - See allocations calculated automatically
3. **Go to** Owed by You page
4. **Add a debt:** ₹3,000 to test
5. **Try to settle it:**
   - If within allocation → Settles successfully ✅
   - If exceeds allocation → Shows error message ⚠️

**✅ Done!** System is working!

---

## 💡 How It Works (Simple Explanation)

### The Problem
You have ₹12,000 for debts. You owe two people:
- Person A: ₹10,000
- Person B: ₹5,000

You pay Person A → ₹2,000 left
But you can't pay Person B (needs ₹5,000)
**What happens to the ₹2,000?**

### The Solution
The system **automatically returns the ₹2,000** to your Available balance!

Now you can:
- Use it for something else
- Reallocate it
- Let it accumulate

---

## 🎯 Key Features

### 1. Percentage-Based Allocation
Set once, works forever as your income changes.

**Example:**
- Income: ₹50,000
- Debts: 40% = ₹20,000 ← Auto-calculated

Next month:
- Income: ₹60,000
- Debts: 40% = ₹24,000 ← Auto-updates

### 2. Smart Limits
Can't overspend in a category.

**Example:**
- Allocated for debts: ₹10,000
- Try to settle ₹15,000 debt
- **System blocks it** ⛔
- Shows: "Insufficient allocation"

### 3. Automatic Returns
Leftover funds come back automatically.

**Example:**
- Allocated: ₹10,000
- Settle debt: ₹7,000
- Remaining: ₹3,000
- Can't use ₹3,000 for anything else
- **System returns ₹3,000 to Available** ✅

---

## 📊 Where to Find Things

### Available Page (`/dashboard/available`)
- **Top card:** Total available balance
- **Allocation section:** Set/edit your allocations
- **Shows:** Income, Expenses, Returned Funds

### Owed by You (`/dashboard/owed-by-you`)
- **Top card:** Shows how much allocated for debts
- **Table:** Your debts with settle checkbox
- **Enforces:** Allocation limits on settlement

### Dashboard (`/dashboard`)
- **Available widget:** Updates when allocation changes
- **Click it:** Goes to Available page

---

## 📋 Common Scenarios

### Scenario 1: First Time Setup
1. No allocation set yet
2. Try to settle a debt
3. Error: "No budget allocated"
4. Click link → Goes to Available page
5. Set allocation
6. Return and settle debt ✅

### Scenario 2: Can't Afford a Debt
1. Allocated ₹5,000 for debts
2. Debt is ₹8,000
3. Try to settle
4. Error: "Insufficient allocation"
5. Options:
   - Increase debt allocation %
   - Wait for more income
   - Settle a smaller debt first

### Scenario 3: Partial Funds Left
1. Allocated ₹15,000 for debts
2. Debts: ₹8,000 and ₹10,000
3. Settle ₹8,000 debt
4. Remaining: ₹7,000
5. Can't settle ₹10,000 debt with ₹7,000
6. **₹7,000 returns to Available** ✅
7. Available balance increases

---

## ⚡ Quick Tips

### Tip 1: Start Conservative
- First time? Try:
  - Savings: 20%
  - Investments: 10%
  - Debts: 30%
  - Unallocated: 40%
- Adjust later based on experience

### Tip 2: Check "Returned Funds"
- Available page shows returned funds separately
- Green color = money came back
- Click to see total returned this month

### Tip 3: Reallocate Anytime
- Allocations aren't locked
- Edit whenever your priorities change
- Takes effect immediately

### Tip 4: Use Unallocated
- Don't allocate 100%
- Keep 10-20% unallocated
- Use for unexpected expenses

---

## 🧪 Quick Test

### 5-Minute Complete Test

**Setup:**
```
1. Add Income: ₹20,000
2. Set Allocation:
   - Debts: 50% = ₹10,000
3. Add Debts:
   - Debt A: ₹7,000
   - Debt B: ₹5,000
```

**Test 1: Successful Settlement**
```
1. Settle Debt A (₹7,000)
2. Expected: ✅ Debt settled
3. Expected: Remaining ₹3,000 (can't settle Debt B)
4. Expected: ₹3,000 returned to Available
```

**Test 2: Check Returned Funds**
```
1. Go to Available page
2. Expected: Returned Funds shows +₹3,000
3. Expected: Total Available increased by ₹3,000
```

**Test 3: Settle Second Debt**
```
1. Go back to Owed by You
2. Try to settle Debt B (₹5,000)
3. Expected: Error "Insufficient allocation"
4. Reason: Only ₹3,000 allocated (₹7,000 already used)
```

**Test 4: Increase Allocation**
```
1. Go to Available page
2. Increase Debts to 60%
3. Save
4. Go back to Owed by You
5. Now can settle Debt B ✅
```

---

## 🎨 Visual Guide

### Available Page Layout
```
┌─────────────────────────────────────┐
│     Total Available Balance         │
│         ₹20,000                     │
│                                     │
│  Income: ₹25,000                    │
│  Expenses: ₹5,000                   │
│  Returned: +₹0                      │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│   Budget Allocation                 │
│   [Edit Allocation]                 │
│                                     │
│   Savings: 30%      = ₹6,000        │
│   Investments: 20%  = ₹4,000        │
│   Debts: 40%        = ₹8,000        │
│   Unallocated: 10%  = ₹2,000        │
└─────────────────────────────────────┘
```

### Owed by You Page
```
┌─────────────────────────────────────┐
│   Allocated for Debts               │
│   ₹8,000                            │
└─────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Person  │ Amount │ Settled │ Action  │
├──────────────────────────────────────┤
│ John    │ ₹3,000 │ [ ]     │ Extend  │
│ Sarah   │ ₹5,000 │ [ ]     │ Extend  │
└──────────────────────────────────────┘
```

---

## 🐛 Troubleshooting

### Problem: Can't save allocation
**Solution:** Make sure total ≤ 100%

### Problem: Can't settle debt
**Causes:**
1. No allocation set → Go set one
2. Insufficient allocation → Increase %
3. Already used allocation → Wait for next month or increase

### Problem: Returned funds not showing
**Check:**
1. Did settlement succeed?
2. Was there leftover money?
3. Refresh the page

### Problem: Wrong amounts
**Check:**
1. Income/expense correct?
2. Allocation % saved correctly?
3. Try editing and resaving

---

## 📚 Next Steps

**After setup:**
1. ✅ Use for a week
2. ✅ Adjust allocations based on experience
3. ✅ Check returned funds regularly
4. ✅ Review allocation monthly

**Advanced:**
- Read full documentation: `/BUDGET_ALLOCATION_SYSTEM.md`
- Understand database schema
- Explore utility functions
- Plan future enhancements

---

## ✨ Benefits You'll See

### Week 1
- ✅ Clear spending limits
- ✅ No more overspending on debts
- ✅ Better visibility

### Month 1
- ✅ Understand your patterns
- ✅ Optimize allocations
- ✅ More control

### Long Term
- ✅ Financial discipline
- ✅ Goal achievement
- ✅ Peace of mind

---

## 🎯 Summary

**What You Did:**
1. ✅ Ran migration (created tables)
2. ✅ Set allocations (percentages)
3. ✅ Tested system (settled debts)

**What You Get:**
- 💰 Budget control
- 🔒 Spending limits
- ♻️ Automatic returns
- 📊 Clear visibility

**What's Next:**
- Use it daily
- Adjust as needed
- Track your progress

**Need Help?**
- Check full docs: `BUDGET_ALLOCATION_SYSTEM.md`
- Review code: `src/lib/allocation-utils.ts`
- Test scenarios included in main docs

---

**You're all set! Start managing your budget like a pro! 🚀**
