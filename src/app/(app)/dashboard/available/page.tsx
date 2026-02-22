"use client";

import * as React from "react";
import Link from "next/link";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface BudgetAllocation {
  id: string;
  user_id: string;
  savings_amount: number;
  investments_amount: number;
  debts_amount: number;
  expenses_amount: number;
  created_at: string;
  updated_at: string;
}

export default function AvailablePage() {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  
  // Financial data
  const [incomeTotal, setIncomeTotal] = React.useState(0);
  const [expenseTotal, setExpenseTotal] = React.useState(0);
  const [returnedFunds, setReturnedFunds] = React.useState(0);
  
  // Allocation data
  const [allocation, setAllocation] = React.useState<BudgetAllocation | null>(null);
  const [editMode, setEditMode] = React.useState(false);
  const [formData, setFormData] = React.useState({
    savings_amount: 0,
    investments_amount: 0,
    debts_amount: 0,
    expenses_amount: 0,
  });

  // Calculate totals
  const availableBalance = incomeTotal - expenseTotal + returnedFunds;
  const totalAllocated = formData.savings_amount + formData.investments_amount + formData.debts_amount + formData.expenses_amount;
  const remainingToAllocate = availableBalance - totalAllocated;

  // Load income and expense totals
  const loadFinancialData = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      // Get current month's income
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

      const [incomeResult, expenseResult] = await Promise.all([
        supabase
          .from('incomes')
          .select('amount')
          .eq('user_id', user.id)
          .gte('occurred_on', startOfMonth)
          .lte('occurred_on', endOfMonth),
        supabase
          .from('expenses')
          .select('amount')
          .eq('user_id', user.id)
          .gte('occurred_on', startOfMonth)
          .lte('occurred_on', endOfMonth),
      ]);

      if (incomeResult.error) throw incomeResult.error;
      if (expenseResult.error) throw expenseResult.error;

      const income = (incomeResult.data || []).reduce((sum, r) => sum + Number(r.amount || 0), 0);
      const expense = (expenseResult.data || []).reduce((sum, r) => sum + Number(r.amount || 0), 0);

      setIncomeTotal(income);
      setExpenseTotal(expense);
    } catch (e: any) {
      console.error('Failed to load financial data:', e);
    }
  }, []);

  // Load debt repayments received (money people paid back to you)
  const loadReturnedFunds = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      // Get current month's date range
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

      // Fetch debt repayments from incomes (people who paid you back)
      const { data, error: fetchError } = await supabase
        .from('incomes')
        .select('amount')
        .eq('user_id', user.id)
        .eq('category_id', 'Debt Repayment')
        .gte('occurred_on', startOfMonth)
        .lte('occurred_on', endOfMonth);

      if (fetchError) throw fetchError;

      const total = (data || []).reduce((sum, r) => sum + Number(r.amount || 0), 0);
      setReturnedFunds(total);
    } catch (e: any) {
      console.error('Failed to load returned funds:', e);
    }
  }, []);

  // Load budget allocation
  const loadAllocation = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in");
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('budget_allocations')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 = no rows returned
        throw fetchError;
      }

      if (data) {
        setAllocation(data);
        setFormData({
          savings_amount: data.savings_amount || 0,
          investments_amount: data.investments_amount || 0,
          debts_amount: data.debts_amount || 0,
          expenses_amount: data.expenses_amount || 0,
        });
      } else {
        // No allocation exists, set defaults
        setFormData({
          savings_amount: 0,
          investments_amount: 0,
          debts_amount: 0,
          expenses_amount: 0,
        });
      }
    } catch (e: any) {
      setError(e?.message || "Failed to load allocation");
      console.error('Failed to load allocation:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadFinancialData();
    loadReturnedFunds();
    loadAllocation();

    // Listen for updates
    const handleFinancialUpdate = () => {
      loadFinancialData();
      loadReturnedFunds();
    };

    window.addEventListener('incomeUpdated', handleFinancialUpdate);
    window.addEventListener('expenseUpdated', handleFinancialUpdate);
    window.addEventListener('allocationReturned', loadReturnedFunds);

    return () => {
      window.removeEventListener('incomeUpdated', handleFinancialUpdate);
      window.removeEventListener('expenseUpdated', handleFinancialUpdate);
      window.removeEventListener('allocationReturned', loadReturnedFunds);
    };
  }, [loadFinancialData, loadReturnedFunds, loadAllocation]);

  const handleAmountChange = (field: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    
    if (numValue < 0) {
      setError("Amount cannot be negative");
      return;
    }

    const newFormData = { ...formData, [field]: numValue };
    const total = newFormData.savings_amount + newFormData.investments_amount + 
                  newFormData.debts_amount + newFormData.expenses_amount;

    if (total > availableBalance) {
      setError(`Total allocation (₹${total.toLocaleString()}) exceeds available balance (₹${availableBalance.toLocaleString()})`);
      return;
    }

    setError(null);
    setFormData(newFormData);
  };

  const handleSaveAllocation = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in");
        return;
      }

      const total = formData.savings_amount + formData.investments_amount + formData.debts_amount + formData.expenses_amount;

      if (total > availableBalance) {
        setError(`Total allocation (₹${total.toLocaleString()}) exceeds available balance (₹${availableBalance.toLocaleString()})`);
        return;
      }

      const allocationData = {
        user_id: user.id,
        savings_amount: formData.savings_amount,
        investments_amount: formData.investments_amount,
        debts_amount: formData.debts_amount,
        expenses_amount: formData.expenses_amount,
      };

      if (allocation) {
        // Update existing allocation
        const { error: updateError } = await supabase
          .from('budget_allocations')
          .update(allocationData)
          .eq('id', allocation.id);

        if (updateError) throw updateError;
      } else {
        // Insert new allocation
        const { error: insertError } = await supabase
          .from('budget_allocations')
          .insert([allocationData]);

        if (insertError) throw insertError;
      }

      await loadAllocation();
      setEditMode(false);
      setSuccess("Budget allocation saved successfully!");
      
      // Dispatch event for dashboard
      window.dispatchEvent(new Event('allocationUpdated'));

      setTimeout(() => setSuccess(null), 3000);
    } catch (e: any) {
      setError(e?.message || "Failed to save allocation");
      console.error('Failed to save allocation:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    if (allocation) {
      setFormData({
        savings_amount: allocation.savings_amount || 0,
        investments_amount: allocation.investments_amount || 0,
        debts_amount: allocation.debts_amount || 0,
        expenses_amount: allocation.expenses_amount || 0,
      });
    }
    setEditMode(false);
    setError(null);
  };

  return (
    <div className="grid gap-6 p-6 max-w-5xl mx-auto">
      {/* Header with back button */}
      <div className="relative py-6">
        <div className="absolute left-0 top-1/2 -translate-y-1/2">
          <Link href="/dashboard">
            <Button size="sm">← Dashboard</Button>
          </Link>
        </div>
        <h1 className="text-3xl font-semibold text-center">Available Balance</h1>
      </div>

      {/* Success Message */}
      {success && (
        <div className="rounded-lg border border-green-500 bg-green-500/10 p-4 text-green-600 text-sm">
          {success}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive text-sm">
          {error}
        </div>
      )}

      {/* Available Balance Card */}
      <div className="rounded-lg border p-8 bg-gradient-to-br from-secondary/5 to-secondary/10">
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="text-sm text-muted-foreground">Total Available Balance</div>
          <div className="text-6xl font-bold text-secondary">₹{availableBalance.toLocaleString()}</div>
          <div className="grid grid-cols-3 gap-6 text-center text-sm mt-6">
            <div>
              <div className="text-muted-foreground">Income</div>
              <div className="font-semibold text-lg">₹{incomeTotal.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Expenses</div>
              <div className="font-semibold text-lg">₹{expenseTotal.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Debt Repayments Received</div>
              <div className="text-xs text-muted-foreground/70">Money paid back to you</div>
              <div className="font-semibold text-lg text-green-600">+₹{returnedFunds.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Allocation Section */}
      <div className="rounded-lg border p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">Budget Allocation</h2>
          {!editMode && (
            <Button onClick={() => setEditMode(true)} variant="outline">
              {allocation ? "Edit Allocation" : "Set Allocation"}
            </Button>
          )}
        </div>

        <p className="text-muted-foreground mb-6">
          Allocate specific amounts from your available balance to different categories. These amounts will be the maximum you can use in each category.
        </p>

        {editMode ? (
          <div className="space-y-6">
            {/* Allocation Form */}
            <div className="grid gap-6">
              {/* Savings */}
              <div className="space-y-2">
                <Label htmlFor="savings">Savings Allocation</Label>
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground">₹</span>
                  <Input
                    id="savings"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.savings_amount}
                    onChange={(e) => handleAmountChange('savings_amount', e.target.value)}
                    className="flex-1"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Investments */}
              <div className="space-y-2">
                <Label htmlFor="investments">Investments Allocation</Label>
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground">₹</span>
                  <Input
                    id="investments"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.investments_amount}
                    onChange={(e) => handleAmountChange('investments_amount', e.target.value)}
                    className="flex-1"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Debts */}
              <div className="space-y-2">
                <Label htmlFor="debts">Debts Allocation</Label>
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground">₹</span>
                  <Input
                    id="debts"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.debts_amount}
                    onChange={(e) => handleAmountChange('debts_amount', e.target.value)}
                    className="flex-1"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Expenses */}
              <div className="space-y-2">
                <Label htmlFor="expenses">Monthly Expenses Allocation</Label>
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground">₹</span>
                  <Input
                    id="expenses"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.expenses_amount}
                    onChange={(e) => handleAmountChange('expenses_amount', e.target.value)}
                    className="flex-1"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="space-y-3 p-4 bg-muted rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Total to Allocate</span>
                  <span className="font-semibold text-lg">₹{totalAllocated.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium">Available Balance</span>
                  <span className="font-semibold text-lg">₹{availableBalance.toLocaleString()}</span>
                </div>
                <div className="border-t pt-3 flex items-center justify-between">
                  <span className="font-semibold">Remaining</span>
                  <span className={`font-bold text-lg ${remainingToAllocate < 0 ? 'text-destructive' : 'text-green-600'}`}>
                    ₹{remainingToAllocate.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Allocation Progress</span>
                  <span className={totalAllocated > availableBalance ? 'text-destructive font-semibold' : 'font-semibold'}>
                    {availableBalance > 0 ? ((totalAllocated / availableBalance) * 100).toFixed(1) : 0}% allocated
                  </span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${totalAllocated > availableBalance ? 'bg-destructive' : 'bg-secondary'}`}
                    style={{ width: `${Math.min((totalAllocated / availableBalance) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button onClick={handleCancelEdit} variant="outline" className="flex-1" disabled={loading}>
                Cancel
              </Button>
              <Button 
                onClick={handleSaveAllocation} 
                className="flex-1" 
                disabled={loading || totalAllocated > availableBalance}
              >
                {loading ? "Saving..." : "Save Allocation"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {allocation && (allocation.savings_amount > 0 || allocation.investments_amount > 0 || allocation.debts_amount > 0 || allocation.expenses_amount > 0) ? (
              <>
                {/* Allocation Display */}
                <div className="grid gap-4">
                  {allocation.savings_amount > 0 && (
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <div className="font-medium">Savings</div>
                        <div className="text-sm text-muted-foreground">For building your savings goals</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-lg">₹{allocation.savings_amount.toLocaleString()}</div>
                        <div className="text-sm text-muted-foreground">allocated</div>
                      </div>
                    </div>
                  )}

                  {allocation.investments_amount > 0 && (
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <div className="font-medium">Investments</div>
                        <div className="text-sm text-muted-foreground">For growing your wealth</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-lg">₹{allocation.investments_amount.toLocaleString()}</div>
                        <div className="text-sm text-muted-foreground">allocated</div>
                      </div>
                    </div>
                  )}

                  {allocation.debts_amount > 0 && (
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <div className="font-medium">Debts</div>
                        <div className="text-sm text-muted-foreground">For paying off what you owe</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-lg">₹{allocation.debts_amount.toLocaleString()}</div>
                        <div className="text-sm text-muted-foreground">allocated</div>
                      </div>
                    </div>
                  )}

                  {allocation.expenses_amount > 0 && (
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <div className="font-medium">Monthly Expenses</div>
                        <div className="text-sm text-muted-foreground">For regular monthly spending</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-lg">₹{allocation.expenses_amount.toLocaleString()}</div>
                        <div className="text-sm text-muted-foreground">allocated</div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div>
                      <div className="font-medium">Unallocated</div>
                      <div className="text-sm text-muted-foreground">Free to use anywhere</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-lg">
                        ₹{(availableBalance - (allocation.savings_amount + allocation.investments_amount + allocation.debts_amount + allocation.expenses_amount)).toLocaleString()}
                      </div>
                      <div className="text-sm text-muted-foreground">remaining</div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No budget allocation set. Click "Set Allocation" to get started.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Info Card */}
      <div className="rounded-lg border p-6 bg-blue-500/5 border-blue-500/20">
        <h3 className="font-semibold mb-2 flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          How Budget Allocation Works
        </h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>• Set <strong>specific amounts</strong> for Savings, Investments, Debts, and Monthly Expenses</li>
          <li>• Allocated amounts are the <strong>maximum</strong> you can spend in each category</li>
          <li>• Your available balance reduces as you allocate funds</li>
          <li>• Track how much you've used vs. allocated in each category</li>
          <li>• You can adjust allocations anytime based on your financial goals</li>
        </ul>
      </div>
    </div>
  );
}
