# Dashboard Modals Implementation - Stage 3

## 🎯 Changes Needed

### **Add 3 New Modals:**
1. Income Modal - Show recent incomes
2. Expense Modal - Show recent expenses  
3. Available Modal - Show allocation breakdown

---

## 📝 Implementation Steps

### **Step 1: Add State Variables** (After line 228)

```typescript
const [incomeModalOpen, setIncomeModalOpen] = React.useState(false);
const [incomeDetails, setIncomeDetails] = React.useState<any[]>([]);
const [expenseModalOpen, setExpenseModalOpen] = React.useState(false);
const [expenseDetails, setExpenseDetails] = React.useState<any[]>([]);
const [availableModalOpen, setAvailableModalOpen] = React.useState(false);
const [allocationDetails, setAllocationDetails] = React.useState<any>(null);
```

### **Step 2: Add Load Functions** (After existing load functions)

```typescript
// Load income details
const loadIncomeDetails = React.useCallback(async () => {
  try {
    const supabase = createSupabaseBrowser();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

    const { data, error } = await supabase
      .from('incomes')
      .select('*')
      .eq('user_id', user.id)
      .gte('occurred_on', startOfMonth)
      .lte('occurred_on', endOfMonth)
      .order('occurred_on', { ascending: false });

    if (error) throw error;
    setIncomeDetails(data || []);
  } catch (e) {
    console.error('Failed to load income details', e);
  }
}, []);

// Load expense details  
const loadExpenseDetails = React.useCallback(async () => {
  try {
    const supabase = createSupabaseBrowser();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('user_id', user.id)
      .gte('occurred_on', startOfMonth)
      .lte('occurred_on', endOfMonth)
      .order('occurred_on', { ascending: false });

    if (error) throw error;
    setExpenseDetails(data || []);
  } catch (e) {
    console.error('Failed to load expense details', e);
  }
}, []);

// Load allocation details
const loadAllocationDetails = React.useCallback(async () => {
  try {
    const supabase = createSupabaseBrowser();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('budget_allocations')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    setAllocationDetails(data);
  } catch (e) {
    console.error('Failed to load allocation details', e);
  }
}, []);
```

### **Step 3: Add Modal Handlers** (After existing handlers)

```typescript
// Income modal handlers
const handleOpenIncomeModal = () => {
  setIncomeModalOpen(true);
  loadIncomeDetails();
};

const handleCloseIncomeModal = () => {
  setIncomeModalOpen(false);
};

// Expense modal handlers
const handleOpenExpenseModal = () => {
  setExpenseModalOpen(true);
  loadExpenseDetails();
};

const handleCloseExpenseModal = () => {
  setExpenseModalOpen(false);
};

// Available modal handlers
const handleOpenAvailableModal = () => {
  setAvailableModalOpen(true);
  loadAllocationDetails();
};

const handleCloseAvailableModal = () => {
  setAvailableModalOpen(false);
};
```

### **Step 4: Update ESC Key Handler** (Modify existing useEffect)

Add to the escape key handler:
```typescript
if (e.key === "Escape") {
  if (availableModalOpen) {
    handleCloseAvailableModal();
  } else if (expenseModalOpen) {
    handleCloseExpenseModal();
  } else if (incomeModalOpen) {
    handleCloseIncomeModal();
  } else if (savingsModalOpen) {
    // ... existing code
  }
}
```

### **Step 5: Make Widgets Clickable** (Lines 818-825, 867-870)

**Income Widget:**
```typescript
<button
  onClick={handleOpenIncomeModal}
  className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between transition-colors hover:bg-accent hover:text-accent-foreground text-left w-full"
>
  <div className="text-sm text-muted-foreground mb-2">Income</div>
  <div className="text-2xl font-semibold">₹{incomeTotal.toLocaleString()}</div>
</button>
```

**Expense Widget:**
```typescript
<button
  onClick={handleOpenExpenseModal}
  className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between transition-colors hover:bg-accent hover:text-accent-foreground text-left w-full"
>
  <div className="text-sm text-muted-foreground mb-2">Expense</div>
  <div className="text-2xl font-semibold">₹{expenseTotal.toLocaleString()}</div>
</button>
```

**Available Widget:**
```typescript
<button
  onClick={handleOpenAvailableModal}
  className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between transition-colors hover:bg-accent hover:text-accent-foreground text-left w-full"
>
  <div className="text-sm text-muted-foreground mb-2">Available</div>
  <div className="text-2xl font-semibold">₹{(incomeTotal - expenseTotal).toLocaleString()}</div>
</button>
```

### **Step 6: Add Modal JSX** (After existing modals, before closing div)

Income, Expense, and Available modals following the same pattern as Subscriptions/Debts/Savings modals.

---

## ✅ Files to Modify

1. `/src/app/(app)/dashboard/overview.tsx` - Main file with all changes

---

## 🧪 Testing

After implementation:
1. Click Income widget → See recent incomes
2. Click Expense widget → See recent expenses
3. Click Available widget → See allocation breakdown
4. ESC key closes modals
5. Click backdrop closes modals
6. "Manage" buttons navigate to respective pages
