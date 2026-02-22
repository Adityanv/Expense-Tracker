import { createSupabaseBrowser } from "./supabase/client";

export interface AllocationLimits {
  savingsLimit: number;
  investmentsLimit: number;
  debtsLimit: number;
  availableBalance: number;
}

/**
 * Get the current allocation limits for the user
 */
export async function getAllocationLimits(): Promise<AllocationLimits> {
  const supabase = createSupabaseBrowser();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  // Get current month's income and expenses
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

  const [incomeResult, expenseResult, allocationResult, debtRepaymentsResult] = await Promise.all([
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
    supabase
      .from('budget_allocations')
      .select('*')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('incomes')
      .select('amount')
      .eq('user_id', user.id)
      .eq('category_id', 'Debt Repayment')
      .gte('occurred_on', startOfMonth)
      .lte('occurred_on', endOfMonth),
  ]);

  if (incomeResult.error) throw incomeResult.error;
  if (expenseResult.error) throw expenseResult.error;

  const income = (incomeResult.data || []).reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const expense = (expenseResult.data || []).reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const debtRepayments = (debtRepaymentsResult.data || []).reduce((sum, r) => sum + Number(r.amount || 0), 0);

  // Base available for allocation calculation
  // Note: income already includes debt repayments, so base = income - expense
  const baseAvailable = income - expense;
  
  // Total available is same as base (debt repayments already in income)
  const totalAvailable = baseAvailable;

  // If no allocation exists, everything is available as unallocated
  if (allocationResult.error || !allocationResult.data) {
    return {
      savingsLimit: 0,
      investmentsLimit: 0,
      debtsLimit: 0,
      availableBalance: totalAvailable,
    };
  }

  const allocation = allocationResult.data;

  // Calculate allocations based on BASE available (without returned funds)
  // This prevents circular increase when funds are returned
  return {
    savingsLimit: (baseAvailable * allocation.savings_percentage) / 100,
    investmentsLimit: (baseAvailable * allocation.investments_percentage) / 100,
    debtsLimit: (baseAvailable * allocation.debts_percentage) / 100,
    availableBalance: totalAvailable,
  };
}

/**
 * Return unused allocation funds back to available balance
 */
export async function returnUnusedFunds(
  category: 'savings' | 'investments' | 'debts',
  amount: number,
  reason: string
): Promise<void> {
  const supabase = createSupabaseBrowser();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  if (amount <= 0) {
    return; // Nothing to return
  }

  const { error } = await supabase
    .from('allocation_returns')
    .insert([{
      user_id: user.id,
      category,
      amount,
      reason,
    }]);

  if (error) {
    console.error('Failed to return funds:', error);
    throw new Error('Failed to return unused funds');
  }

  // Dispatch event to update dashboard and available page
  window.dispatchEvent(new Event('allocationReturned'));
}

/**
 * Check if a transaction amount is within allocation limits
 */
export function isWithinAllocationLimit(
  amount: number,
  category: 'savings' | 'investments' | 'debts',
  limits: AllocationLimits
): boolean {
  switch (category) {
    case 'savings':
      return amount <= limits.savingsLimit;
    case 'investments':
      return amount <= limits.investmentsLimit;
    case 'debts':
      return amount <= limits.debtsLimit;
    default:
      return false;
  }
}

/**
 * Get used amount from allocation for a category
 */
export async function getUsedAllocation(category: 'savings' | 'investments' | 'debts'): Promise<number> {
  const supabase = createSupabaseBrowser();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  const { data, error } = await supabase
    .from('allocation_usage')
    .select('amount, transaction_type')
    .eq('user_id', user.id)
    .eq('category', category);

  if (error) throw error;

  // Sum up allocations (positive) and returns (negative)
  const total = (data || []).reduce((sum, record) => {
    if (record.transaction_type === 'allocate') {
      return sum + Number(record.amount);
    } else if (record.transaction_type === 'return') {
      return sum - Number(record.amount);
    }
    return sum;
  }, 0);

  return total;
}

/**
 * Record allocation usage
 */
export async function recordAllocationUsage(
  category: 'savings' | 'investments' | 'debts',
  amount: number,
  referenceTable: string,
  referenceId: string,
  notes?: string
): Promise<void> {
  const supabase = createSupabaseBrowser();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  const { error } = await supabase
    .from('allocation_usage')
    .insert([{
      user_id: user.id,
      category,
      amount,
      reference_table: referenceTable,
      reference_id: referenceId,
      transaction_type: 'allocate',
      notes,
    }]);

  if (error) {
    console.error('Failed to record allocation usage:', error);
    throw new Error('Failed to record allocation usage');
  }
}
