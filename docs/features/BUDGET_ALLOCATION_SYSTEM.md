# Budget Allocation System - Complete Documentation

## 🎯 Overview

The Budget Allocation System allows users to allocate their available balance to different financial categories (Savings, Investments, Debts) using percentage-based allocation. The system automatically tracks spending against these limits and returns unused funds when partial allocations occur.

---

## 💡 Key Concept

**Problem Statement:**
You have ₹12,000 allocated for debts. You have two debts:
- Debt A: ₹10,000
- Debt B: ₹5,000

If you settle Debt A (₹10,000), you have ₹2,000 remaining, but you cannot settle Debt B (₹5,000) because it requires ₹5,000.

**Solution:**
The system automatically **returns the unused ₹2,000** to your Available Balance, making it accessible for other purposes.

---

## 🏗️ Architecture

### Database Schema

#### 1. `budget_allocations` Table
Stores user's percentage allocation preferences.

```sql
CREATE TABLE budget_allocations (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  savings_percentage NUMERIC(5,2) DEFAULT 0,
  investments_percentage NUMERIC(5,2) DEFAULT 0,
  debts_percentage NUMERIC(5,2) DEFAULT 0,
  unallocated_percentage NUMERIC(5,2) DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT total_percentage_check CHECK (
    savings_percentage + investments_percentage + 
    debts_percentage + unallocated_percentage = 100
  )
);
```

**Key Features:**
- One row per user (UNIQUE constraint on user_id)
- Percentages must total 100%
- Auto-updates `updated_at` on changes

#### 2. `allocation_usage` Table
Tracks how allocated funds are being used.

```sql
CREATE TABLE allocation_usage (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  category TEXT CHECK (category IN ('savings', 'investments', 'debts')),
  amount NUMERIC(12,2) NOT NULL,
  reference_table TEXT NOT NULL,
  reference_id UUID NOT NULL,
  transaction_type TEXT CHECK (transaction_type IN ('allocate', 'return')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT
);
```

**Purpose:**
- Track allocation spending
- Record returns/refunds
- Link to source transactions

#### 3. `allocation_returns` Table
Tracks funds returned to Available when not fully used.

```sql
CREATE TABLE allocation_returns (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  category TEXT CHECK (category IN ('savings', 'investments', 'debts')),
  amount NUMERIC(12,2) NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:**
- Record all returned funds
- Provide audit trail
- Calculate total returned amount

---

## 📊 Available Balance Calculation

```
Available Balance = Income - Expenses + Returned Funds

Where:
- Income: Current month's total income
- Expenses: Current month's total expenses
- Returned Funds: Sum of all allocation_returns.amount
```

### Allocated Amounts

```
Savings Allocated = (Available Balance × savings_percentage) / 100
Investments Allocated = (Available Balance × investments_percentage) / 100
Debts Allocated = (Available Balance × debts_percentage) / 100
Unallocated = (Available Balance × unallocated_percentage) / 100
```

---

## 🔄 Workflows

### 1. Setting Up Budget Allocation

**User Flow:**
1. Navigate to `/dashboard/available`
2. Click "Set Allocation" (or "Edit Allocation")
3. Enter percentages for each category
4. System validates total ≤ 100%
5. Click "Save Allocation"
6. Allocation saved, amounts calculated

**Example:**
- Available Balance: ₹50,000
- Set allocation:
  - Savings: 30% → ₹15,000
  - Investments: 20% → ₹10,000
  - Debts: 40% → ₹20,000
  - Unallocated: 10% → ₹5,000

### 2. Settling Debts (Allocation Enforcement)

**User Flow:**
1. Go to `/dashboard/owed-by-you`
2. See total allocated for debts at top
3. Click checkbox to settle a debt
4. System checks:
   - Is allocation set? (if not, show error)
   - Is debt amount ≤ allocated amount?
   - Is debt amount ≤ remaining allocation after other debts?
5. If valid:
   - Mark debt as settled
   - Calculate unused funds
   - Return unused funds to Available
6. Available balance updates automatically

**Example Scenario:**

**Initial State:**
- Allocated for Debts: ₹20,000
- Debts:
  - Debt 1: ₹12,000 (unsettled)
  - Debt 2: ₹5,000 (unsettled)
  - Debt 3: ₹8,000 (unsettled)

**Action: Settle Debt 1 (₹12,000)**
1. Remaining allocation after settling: ₹20,000 - ₹12,000 = ₹8,000
2. Unused funds check:
   - Can we settle Debt 2 (₹5,000)? Yes, ₹8,000 > ₹5,000
   - Can we settle Debt 3 (₹8,000)? Yes, ₹8,000 = ₹8,000
3. No unused funds returned (can still settle others)

**Action: Also Settle Debt 2 (₹5,000)**
1. Remaining allocation: ₹8,000 - ₹5,000 = ₹3,000
2. Unused funds check:
   - Cannot settle Debt 3 (₹8,000) with remaining ₹3,000
3. **Return ₹3,000 to Available Balance**
4. Reason logged: "Leftover from settling debt (insufficient for remaining debts)"

**Final State:**
- Debts settled: Debt 1 & Debt 2
- Remaining debt: Debt 3 (₹8,000)
- Available Balance increased by: +₹3,000
- Returned funds shown in Available page

### 3. Unused Funds Return Logic

**When funds are returned:**
1. User settles a debt
2. System calculates remaining allocation
3. System checks all other unsettled debts
4. If remaining allocation < any single debt, funds unusable
5. Return unused amount to Available
6. Insert record into `allocation_returns`
7. Dispatch `allocationReturned` event
8. Dashboard and Available page auto-update

---

## 🖥️ User Interface

### Available Page (`/dashboard/available`)

**Components:**

1. **Total Available Balance Card**
   - Large centered display of total
   - Breakdown: Income, Expenses, Returned Funds
   - Color-coded (Returned Funds in green)

2. **Budget Allocation Section**
   - Edit mode: Input fields for percentages
   - View mode: Display cards for each category
   - Real-time calculation of amounts
   - Progress bar showing total allocation
   - Validation (total cannot exceed 100%)

3. **Info Card**
   - Explains how allocation works
   - Lists key features
   - Links to relevant pages

**Features:**
- ✅ Real-time percentage to amount conversion
- ✅ Visual progress bar (red if > 100%)
- ✅ Automatic unallocated calculation
- ✅ Edit/Save/Cancel functionality
- ✅ Success/Error messages
- ✅ Event dispatch for dashboard updates

### Owed by You Page (`/dashboard/owed-by-you`)

**New Components:**

1. **Allocation Info Card** (shown when debts exist)
   - Displays allocated amount for debts
   - Link to set allocation if none exists
   - Prominent, visible placement

2. **Enhanced Settlement Logic**
   - Validates against allocation before settling
   - Shows clear error messages if insufficient
   - Automatic unused funds return
   - Loading state during settlement

**Error Messages:**
- "No budget allocated for debts. Please set an allocation in the Available page."
- "Insufficient allocation. You have ₹X allocated for debts, but this debt is ₹Y."
- "Cannot settle this debt. You need ₹X but only have ₹Y remaining after other debts."

---

## 🔧 Utility Functions

Located in `/src/lib/allocation-utils.ts`

### `getAllocationLimits()`
```typescript
interface AllocationLimits {
  savingsLimit: number;
  investmentsLimit: number;
  debtsLimit: number;
  availableBalance: number;
}
```
**Purpose:** Fetch current allocation limits and available balance
**Returns:** Object with allocated amounts for each category

### `returnUnusedFunds(category, amount, reason)`
```typescript
async function returnUnusedFunds(
  category: 'savings' | 'investments' | 'debts',
  amount: number,
  reason: string
): Promise<void>
```
**Purpose:** Return unused allocation funds to Available
**Side Effects:** 
- Inserts record into `allocation_returns`
- Dispatches `allocationReturned` event

### `isWithinAllocationLimit(amount, category, limits)`
```typescript
function isWithinAllocationLimit(
  amount: number,
  category: 'savings' | 'investments' | 'debts',
  limits: AllocationLimits
): boolean
```
**Purpose:** Check if an amount is within allocation limits

### `getUsedAllocation(category)`
```typescript
async function getUsedAllocation(
  category: 'savings' | 'investments' | 'debts'
): Promise<number>
```
**Purpose:** Calculate how much of allocation is already used

### `recordAllocationUsage(...)`
```typescript
async function recordAllocationUsage(
  category: 'savings' | 'investments' | 'debts',
  amount: number,
  referenceTable: string,
  referenceId: string,
  notes?: string
): Promise<void>
```
**Purpose:** Record when allocation is spent
**Note:** Currently prepared for future use

---

## 📡 Events System

### Dispatched Events

**`allocationUpdated`**
- **Trigger:** User saves budget allocation
- **Purpose:** Notify dashboard to refresh
- **Usage:** Update Available widget calculations

**`allocationReturned`**
- **Trigger:** Unused funds returned to Available
- **Purpose:** Notify UI components to reload
- **Usage:** Update Available page, dashboard widgets

### Event Listeners

**Available Page:**
- Listens: `incomeUpdated`, `expenseUpdated`, `allocationReturned`
- Action: Reload financial data and returned funds

**Owed by You Page:**
- Listens: (none currently, could add for real-time updates)
- Action: Auto-refresh on settlement

---

## 🧪 Testing Guide

### Test Scenario 1: Set Up Allocation

1. **Navigate** to `/dashboard/available`
2. **Click** "Set Allocation"
3. **Enter:**
   - Savings: 30%
   - Investments: 20%
   - Debts: 40%
   - (Unallocated auto-calculates to 10%)
4. **Verify:**
   - Total shows 90%
   - Progress bar at 90%
   - Unallocated shows 10%
   - Amounts calculated correctly
5. **Click** "Save Allocation"
6. **Verify:**
   - Success message appears
   - Display mode shows allocation
   - Amounts displayed correctly

### Test Scenario 2: Partial Debt Settlement with Returns

**Setup:**
1. Set Available Balance: ₹20,000 (via income/expense)
2. Set Debt Allocation: 50% = ₹10,000
3. Add debts:
   - Debt A: ₹7,000
   - Debt B: ₹5,000

**Test Steps:**
1. **Go to** `/dashboard/owed-by-you`
2. **Verify:** Allocation card shows ₹10,000
3. **Settle** Debt A (₹7,000)
4. **Expected:**
   - Debt A marked as settled ✅
   - Remaining: ₹10,000 - ₹7,000 = ₹3,000
   - Cannot settle Debt B (₹5,000) with ₹3,000
   - **₹3,000 automatically returned to Available**
5. **Go to** `/dashboard/available`
6. **Verify:**
   - "Returned Funds" shows +₹3,000
   - Total Available Balance increased by ₹3,000

### Test Scenario 3: No Allocation Set

**Setup:**
1. Delete any existing allocation (or use new user)
2. Add a debt: ₹5,000

**Test Steps:**
1. **Go to** `/dashboard/owed-by-you`
2. **Try to settle** the debt
3. **Expected:**
   - Error message: "No budget allocated for debts. Please set an allocation in the Available page."
   - Debt remains unsettled
   - Link to Available page shown

### Test Scenario 4: Exceeding Allocation Limit

**Setup:**
1. Available Balance: ₹10,000
2. Debt Allocation: 30% = ₹3,000
3. Add debt: ₹5,000

**Test Steps:**
1. **Go to** `/dashboard/owed-by-you`
2. **Try to settle** ₹5,000 debt
3. **Expected:**
   - Error: "Insufficient allocation. You have ₹3,000 allocated for debts, but this debt is ₹5,000."
   - Debt remains unsettled

### Test Scenario 5: Multiple Debts, Insufficient for One

**Setup:**
1. Available Balance: ₹15,000
2. Debt Allocation: 60% = ₹9,000
3. Add debts:
   - Debt A: ₹4,000
   - Debt B: ₹4,000
   - Debt C: ₹6,000

**Test Steps:**
1. **Settle** Debt A (₹4,000)
   - Remaining: ₹9,000 - ₹4,000 = ₹5,000
   - Can still settle Debt B or C individually
   - No return yet
2. **Settle** Debt B (₹4,000)
   - Remaining: ₹5,000 - ₹4,000 = ₹1,000
   - Cannot settle Debt C (₹6,000) with ₹1,000
   - **₹1,000 returned to Available**
3. **Verify** Available page shows +₹1,000 returned

---

## 🔍 Verification Queries

### Check User's Allocation
```sql
SELECT 
  savings_percentage,
  investments_percentage,
  debts_percentage,
  unallocated_percentage,
  created_at,
  updated_at
FROM budget_allocations
WHERE user_id = 'YOUR_USER_ID';
```

### Check Returned Funds
```sql
SELECT 
  category,
  amount,
  reason,
  created_at
FROM allocation_returns
WHERE user_id = 'YOUR_USER_ID'
ORDER BY created_at DESC;
```

### Calculate Total Returned
```sql
SELECT 
  SUM(amount) as total_returned
FROM allocation_returns
WHERE user_id = 'YOUR_USER_ID';
```

### View Allocation Usage (Future)
```sql
SELECT 
  category,
  SUM(CASE WHEN transaction_type = 'allocate' THEN amount ELSE -amount END) as net_used
FROM allocation_usage
WHERE user_id = 'YOUR_USER_ID'
GROUP BY category;
```

---

## 📝 Setup Instructions

### 1. Run Database Migration

1. **Open** Supabase Dashboard → SQL Editor
2. **Run** `/sql/012_budget_allocations.sql`
3. **Verify** tables created:
   - `budget_allocations`
   - `allocation_usage`
   - `allocation_returns`

### 2. Verify RLS Policies

```sql
-- Check policies exist
SELECT 
  tablename,
  policyname
FROM pg_policies
WHERE tablename IN ('budget_allocations', 'allocation_usage', 'allocation_returns')
ORDER BY tablename, policyname;
```

### 3. Test the System

1. **Create test income:** ₹50,000
2. **Create test expenses:** ₹10,000
3. **Set allocation:** 40% debts
4. **Add test debts:** ₹10,000 and ₹5,000
5. **Settle debts** and verify returns

---

## ⚠️ Important Notes

### Limitations

1. **Savings & Investments:**
   - Currently prepared but not actively enforced
   - Future enhancement to add contribution limits
   - UI exists, backend ready

2. **Monthly Reset:**
   - Allocations persist month-to-month
   - Returned funds accumulate (not auto-reset)
   - Consider adding monthly reset logic if needed

3. **Partial Settlements:**
   - System assumes full debt settlement only
   - No partial payment tracking yet
   - Future: allow partial amounts

### Design Decisions

**Why percentage-based?**
- Flexible as income changes
- Easy to understand (30% to savings)
- Auto-scales with available balance

**Why return unused funds automatically?**
- Prevents "locked" money
- Maximizes financial flexibility
- User doesn't need to manually adjust

**Why check at settlement time?**
- Real-time validation
- Prevents overspending
- Clear error messages

---

## 🚀 Future Enhancements

### Phase 2: Savings Contribution Limits
- Enforce savings allocation when contributing
- Return unused if goal completed early
- Track against monthly limit

### Phase 3: Investment Tracking
- Link to investment platform
- Track contribution against limit
- Auto-return if investment unavailable

### Phase 4: Advanced Features
- Multi-month allocation planning
- Allocation templates (aggressive, conservative, etc.)
- Allocation history and trends
- Smart suggestions based on spending patterns
- Rollover unused allocations to next month

### Phase 5: Notifications
- Alert when approaching allocation limit
- Notify when funds returned
- Monthly allocation summary email

---

## 🐛 Troubleshooting

### Issue: Allocation won't save

**Possible Causes:**
1. Total percentage > 100%
2. Negative percentages entered
3. Database connection issue

**Solutions:**
- Check total in UI (should show error if > 100%)
- Verify all inputs are positive
- Check browser console for errors
- Verify Supabase connection

### Issue: Funds not returning

**Check:**
1. Settlement completed successfully?
2. Was there actually unused funds?
3. Check `allocation_returns` table directly
4. Verify event dispatch working

**Debug:**
```javascript
// In browser console after settlement
window.addEventListener('allocationReturned', () => {
  console.log('Allocation return event fired!');
});
```

### Issue: Wrong allocation amounts

**Check:**
1. Income/expense totals correct?
2. Returned funds calculated right?
3. Percentage saved correctly?

**Verify Calculation:**
```
Available = Income - Expense + Returns
Allocated = (Available × percentage) / 100
```

---

## 📚 Related Documentation

- **Database Schema:** `/sql/012_budget_allocations.sql`
- **Utility Functions:** `/src/lib/allocation-utils.ts`
- **Available Page:** `/src/app/(app)/dashboard/available/page.tsx`
- **Debts Page:** `/src/app/(app)/dashboard/owed-by-you/page.tsx`

---

## ✅ Summary

**What You Can Do:**
- ✅ Set percentage-based budget allocations
- ✅ Allocate to Savings, Investments, Debts
- ✅ Enforce limits when settling debts
- ✅ Automatically return unused funds
- ✅ Track returned funds in Available balance
- ✅ View real-time allocation status
- ✅ Edit allocations anytime

**Key Benefits:**
- 💰 Better budget control
- 🔒 Prevent overspending in categories
- ♻️ Automatic fund recycling
- 📊 Clear visibility of limits
- 🎯 Flexible percentage-based system
- 🚀 Ready for future enhancements

**Pages Affected:**
- `/dashboard/available` - Set and view allocations
- `/dashboard/owed-by-you` - Debt settlements with limits
- `/dashboard` - Widget updates (via events)

Everything is implemented and ready to use! 🎉
