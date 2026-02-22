"use client";

import * as React from "react";
import Link from "next/link";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { PageLoader } from "@/components/ui/loading-spinner";
import { getAllocationLimits, returnUnusedFunds } from "@/lib/allocation-utils";

interface Debt {
  id: string;
  user_id: string;
  type: string;
  person_name: string;
  amount: number;
  description: string | null;
  expected_return_date: string;
  is_settled: boolean;
  created_at: string;
  updated_at: string;
}

interface SettledDebtHistory {
  id: string;
  person_name: string;
  amount: number;
  settled_at: string;
}

export default function OwedByYouPage() {
  const [debts, setDebts] = React.useState<Debt[]>([]);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [debtsAllocatedAmount, setDebtsAllocatedAmount] = React.useState(0);
  const [settlingDebtId, setSettlingDebtId] = React.useState<string | null>(null);
  const [showCongratulations, setShowCongratulations] = React.useState(false);
  const [showRemovalConfirmation, setShowRemovalConfirmation] = React.useState(false);
  const [settledDebt, setSettledDebt] = React.useState<Debt | null>(null);
  const [settledDebtsTotal, setSettledDebtsTotal] = React.useState(0);
  const [settledDebtsHistory, setSettledDebtsHistory] = React.useState<SettledDebtHistory[]>([]);
  const [formData, setFormData] = React.useState({
    personName: "",
    amount: "",
    description: "",
    returnMonth: new Date().toISOString().slice(0, 7), // YYYY-MM format
  });

  // Load debts from Supabase
  const loadDebts = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to view debts");
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('debts')
        .select('*')
        .eq('user_id', user.id)
        .eq('type', 'owed_by_me')
        .order('expected_return_date', { ascending: true });

      if (fetchError) throw fetchError;
      setDebts(data || []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load debts");
      console.error('Failed to load debts', e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadDebts();
  }, [loadDebts]);

  // Recalculate allocation whenever debts change
  React.useEffect(() => {
    loadAllocationLimit();
  }, [debts]);

  const loadAllocationLimit = async () => {
    try {
      const limits = await getAllocationLimits();
      setDebtsAllocatedAmount(limits.debtsLimit);
      
      // Calculate total from CURRENT MONTH's history (persists even if entries deleted)
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const currentMonth = new Date();
        const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
          .toISOString().split('T')[0];
        
        const { data: historyData } = await supabase
          .from('settled_debts_history')
          .select('id, person_name, amount, settled_at')
          .eq('user_id', user.id)
          .eq('settlement_month', firstDayOfMonth)
          .order('settled_at', { ascending: true });
        
        if (historyData) {
          setSettledDebtsHistory(historyData);
          const settledTotal = historyData.reduce((sum, r) => sum + Number(r.amount), 0);
          setSettledDebtsTotal(settledTotal);
        }
      }
    } catch (e) {
      console.error('Failed to load allocation limits:', e);
    }
  };

  const handleAddDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!formData.personName || !formData.amount || !formData.returnMonth) {
        return;
      }

      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to add debts");
        return;
      }

      // Set expected return date to last day of selected month
      const [year, month] = formData.returnMonth.split('-');
      const lastDayOfMonth = new Date(parseInt(year), parseInt(month), 0).getDate();
      const expectedReturnDate = `${year}-${month}-${lastDayOfMonth.toString().padStart(2, '0')}`;

      const { error: insertError } = await supabase
        .from('debts')
        .insert([{
          user_id: user.id,
          type: 'owed_by_me',
          person_name: formData.personName,
          amount: parseFloat(formData.amount),
          description: formData.description || null,
          expected_return_date: expectedReturnDate,
        }]);

      if (insertError) {
        console.error('Database insert error:', insertError);
        throw new Error(insertError.message || 'Failed to add debt');
      }

      await loadDebts();
      
      setFormData({ 
        personName: "", 
        amount: "", 
        description: "",
        returnMonth: new Date().toISOString().slice(0, 7),
      });
      setIsModalOpen(false);
    } catch (e: any) {
      const errorMessage = e?.message || "Failed to add debt";
      setError(errorMessage);
      console.error('Failed to add debt:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSettled = async (debtId: string, currentSettled: boolean) => {
    setSettlingDebtId(debtId);
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("User not authenticated");
        return;
      }
      
      // If marking as settled, check allocation and calculate returns
      if (!currentSettled) {
        // Find the debt being settled
        const debt = debts.find(d => d.id === debtId);
        if (!debt) {
          setError("Debt not found");
          return;
        }

        // Check if we have enough allocated funds
        if (debtsAllocatedAmount === 0) {
          setError("No budget allocated for debts. Please set an allocation in the Available page.");
          return;
        }

        // Calculate remaining allocation after settled debts
        const remainingAllocation = debtsAllocatedAmount - settledDebtsTotal;
        
        // Check: Is this debt amount within our REMAINING allocation?
        if (debt.amount > remainingAllocation) {
          setError(`Insufficient allocation. You have ₹${remainingAllocation.toLocaleString()} remaining (₹${debtsAllocatedAmount.toLocaleString()} original - ₹${settledDebtsTotal.toLocaleString()} used), but this debt is ₹${debt.amount.toLocaleString()}.`);
          return;
        }

        // Calculate how much will be left after settling this debt
        const amountAfterSettlement = debtsAllocatedAmount - debt.amount;
        
        // Get all other unsettled debts
        const otherUnsettledDebts = debts.filter(d => d.id !== debtId && !d.is_settled);
        
        // Check if the remaining amount can settle any other debt
        const canSettleAnyOther = otherUnsettledDebts.some(d => d.amount <= amountAfterSettlement);
        
        // Calculate unused funds to return
        const unusedFunds = canSettleAnyOther ? 0 : amountAfterSettlement;
        
        // Mark debt as settled
        const { error: updateError } = await supabase
          .from('debts')
          .update({ is_settled: true })
          .eq('id', debtId);

        if (updateError) throw updateError;
        
        // Create expense entry for the debt payment
        const today = new Date().toISOString().split('T')[0];
        const { error: expenseError } = await supabase
          .from('expenses')
          .insert([{
            user_id: user.id,
            amount: debt.amount,
            category_id: 'Debt',
            occurred_on: today,
            description: `Debt payment to ${debt.person_name}${debt.description ? ` - ${debt.description}` : ''}`,
            is_recurring: false,
          }]);
        
        if (expenseError) {
          console.error('Failed to create expense entry:', expenseError);
          // Don't throw - settlement succeeded even if expense failed
        }
        
        // Save to history for persistent breakdown
        const currentMonth = new Date();
        const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
          .toISOString().split('T')[0];
        
        const { error: historyError } = await supabase
          .from('settled_debts_history')
          .insert([{
            user_id: user.id,
            person_name: debt.person_name,
            amount: debt.amount,
            description: debt.description,
            settlement_month: firstDayOfMonth,
            original_debt_id: debt.id,
          }]);
        
        if (historyError) {
          console.error('Failed to save settlement history:', historyError);
          // Don't throw - settlement succeeded even if history failed
        }

        // Return unused funds if any
        if (unusedFunds > 0) {
          await returnUnusedFunds(
            'debts',
            unusedFunds,
            `Leftover from settling debt to ${debt.person_name} (₹${debt.amount.toLocaleString()}). Amount insufficient for remaining debts.`
          );
        }

        await loadDebts();
        await loadAllocationLimit();
        
        // Show congratulations modal
        setSettledDebt(debt);
        setShowCongratulations(true);
        
        // Dispatch event to update dashboard
        window.dispatchEvent(new Event('expenseUpdated'));
      } else {
        // Unmarking as settled (simple toggle)
        const { error: updateError } = await supabase
          .from('debts')
          .update({ is_settled: false })
          .eq('id', debtId);

        if (updateError) throw updateError;
        await loadDebts();
      }
    } catch (e: any) {
      console.error('Failed to toggle settled:', e);
      setError(e?.message || "Failed to update");
    } finally {
      setSettlingDebtId(null);
    }
  };

  const handleCongratulationsClose = () => {
    setShowCongratulations(false);
    setShowRemovalConfirmation(true);
  };

  const handleConfirmRemoval = async () => {
    if (!settledDebt) return;
    
    try {
      const supabase = createSupabaseBrowser();
      
      // Delete the debt
      const { error: deleteError } = await supabase
        .from('debts')
        .delete()
        .eq('id', settledDebt.id);
      
      if (deleteError) throw deleteError;
      
      setShowRemovalConfirmation(false);
      setSettledDebt(null);
      await loadDebts();
    } catch (e: any) {
      console.error('Failed to delete debt:', e);
      setError(e?.message || "Failed to remove debt");
    }
  };

  const handleCancelRemoval = () => {
    setShowRemovalConfirmation(false);
    setSettledDebt(null);
  };

  const handleExtendMonth = async (debtId: string, currentDate: string) => {
    try {
      const supabase = createSupabaseBrowser();
      const current = new Date(currentDate);
      const nextMonth = new Date(current.getFullYear(), current.getMonth() + 1, current.getDate());
      
      const { error: updateError } = await supabase
        .from('debts')
        .update({ expected_return_date: nextMonth.toISOString().split('T')[0] })
        .eq('id', debtId);

      if (updateError) throw updateError;
      await loadDebts();
    } catch (e: any) {
      console.error('Failed to extend month:', e);
      setError(e?.message || "Failed to extend");
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setFormData({ 
      personName: "", 
      amount: "", 
      description: "",
      returnMonth: new Date().toISOString().slice(0, 7),
    });
    setError(null);
  };

  const formatReturnDate = (dateString: string): string => {
    const date = new Date(dateString);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                       'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
  };

  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isModalOpen) {
        handleCloseModal();
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isModalOpen]);

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Header - Fixed */}
      <div className="relative py-6 px-6 shrink-0">
        <div className="absolute left-0 top-1/2 -translate-y-1/2">
          <Link href="/dashboard">
            <Button size="sm">← Dashboard</Button>
          </Link>
        </div>
        <h1 className="text-3xl font-semibold text-center">Owed by You</h1>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive text-sm mx-6">
          {error}
        </div>
      )}

      {/* Allocation Info Card - Fixed */}
      {debts.length > 0 && (
        <div className="rounded-lg border p-6 bg-gradient-to-br from-blue-500/5 to-purple-500/5 border-blue-500/20 space-y-4 mx-6 shrink-0">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-semibold">Debt Allocation Breakdown</div>
              <div className="text-xs text-muted-foreground mt-1">
                Track your debt settlement progress
              </div>
            </div>
            {debtsAllocatedAmount === 0 && (
              <Link href="/dashboard/available" className="text-xs text-blue-500 hover:underline">
                Set allocation →
              </Link>
            )}
          </div>

          {/* Calculation Breakdown */}
          <div className="space-y-3 bg-background/50 rounded-lg p-4">
            {/* Original Allocation */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">💰</span>
                <div>
                  <div className="text-sm font-medium">Original Allocation</div>
                  <div className="text-xs text-muted-foreground">Monthly budget for debts</div>
                </div>
              </div>
              <div className="text-xl font-bold text-secondary">₹{debtsAllocatedAmount.toLocaleString()}</div>
            </div>

            {/* Separator Line */}
            {settledDebtsTotal > 0 && (
              <>
                <div className="border-t border-dashed border-border"></div>

                {/* Amount Used */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">✅</span>
                    <div>
                      <div className="text-sm font-medium">Amount Used</div>
                      <div className="text-xs text-muted-foreground">
                        {settledDebtsHistory.length} debt{settledDebtsHistory.length !== 1 ? 's' : ''} settled this month
                      </div>
                    </div>
                  </div>
                  <div className="text-xl font-bold text-green-500">-₹{settledDebtsTotal.toLocaleString()}</div>
                </div>

                {/* Settled Debts List - Shows history even if entries deleted */}
                {settledDebtsHistory.length > 0 && (
                  <div className="ml-10 space-y-1 text-xs">
                    {settledDebtsHistory.map((historyItem) => (
                      <div key={historyItem.id} className="flex items-center justify-between text-muted-foreground">
                        <span>• {historyItem.person_name}</span>
                        <span>₹{Number(historyItem.amount).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="border-t border-border"></div>

                {/* Remaining Available */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">💵</span>
                    <div>
                      <div className="text-sm font-medium">Remaining Available</div>
                      <div className="text-xs text-muted-foreground">Can still be used for other debts</div>
                    </div>
                  </div>
                  <div className="text-xl font-bold text-blue-500">
                    ₹{(debtsAllocatedAmount - settledDebtsTotal).toLocaleString()}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Calculation Formula */}
          {settledDebtsTotal > 0 && (
            <div className="text-xs text-muted-foreground bg-secondary/10 rounded p-3 space-y-1">
              <div className="font-semibold mb-1">📊 Calculation:</div>
              <div className="font-mono">
                Remaining = ₹{debtsAllocatedAmount.toLocaleString()} - ₹{settledDebtsTotal.toLocaleString()} = ₹{(debtsAllocatedAmount - settledDebtsTotal).toLocaleString()}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content - Scrollable */}
      <div className="flex-1 overflow-hidden px-6">
        {loading && debts.length === 0 ? (
          <PageLoader message="Loading debts..." />
        ) : debts.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-center text-muted-foreground text-3xl whitespace-nowrap">
              You have no pending debts to pay. Add one if you owe money to someone.
            </p>
          </div>
        ) : (
          <div className="h-full overflow-y-auto pb-4">
            <div className="rounded-lg border overflow-hidden">
              <div className="overflow-x-auto">
            <table className="w-full table-fixed">
              <colgroup>
                <col style={{ width: '20%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '30%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '10%' }} />
                <col style={{ width: '10%' }} />
              </colgroup>
              <thead className="bg-secondary/30">
                <tr>
                  <th className="px-5 py-4 text-left text-sm font-semibold">Person Name</th>
                  <th className="px-5 py-4 text-left text-sm font-semibold">Amount</th>
                  <th className="px-5 py-4 text-left text-sm font-semibold">Description</th>
                  <th className="px-5 py-4 text-left text-sm font-semibold">Expected Return</th>
                  <th className="px-5 py-4 text-center text-sm font-semibold">Paid</th>
                  <th className="px-5 py-4 text-center text-sm font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {debts.map((debt) => (
                  <tr key={debt.id} className="border-t hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-4 font-medium truncate">{debt.person_name}</td>
                    <td className="px-5 py-4 font-semibold truncate">₹{debt.amount.toLocaleString()}</td>
                    <td className="px-5 py-4 truncate">{debt.description || '—'}</td>
                    <td className="px-5 py-4 truncate">{formatReturnDate(debt.expected_return_date)}</td>
                    <td className="px-5 py-4 text-center">
                      <Checkbox
                        checked={debt.is_settled}
                        onCheckedChange={() => handleToggleSettled(debt.id, debt.is_settled)}
                      />
                    </td>
                    <td className="px-5 py-4 text-center">
                      <button
                        type="button"
                        className="rounded-md inline-flex items-center justify-center transition-colors text-xs font-medium px-2 py-1 bg-secondary text-secondary-foreground hover:bg-secondary/80"
                        onClick={() => handleExtendMonth(debt.id, debt.expected_return_date)}
                      >
                        Extend
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Button - Fixed at Bottom */}
      {!isModalOpen && (
        <div className="flex justify-center py-6 px-6 shrink-0">
          <button
            type="button"
            className="rounded-full bg-secondary text-foreground hover:bg-secondary/80 flex items-center justify-center transition-colors shadow-lg aspect-square"
            onClick={() => setIsModalOpen(true)}
            aria-label="Add debt"
            style={{ 
              width: '90px', 
              height: '90px',
              minWidth: '90px',
              minHeight: '90px',
              maxWidth: '90px',
              maxHeight: '90px',
              borderRadius: '50%'
            }}
          >
            <Plus className="h-10 w-10" strokeWidth={3} />
          </button>
        </div>
      )}

      {/* Add Debt Modal */}
      {isModalOpen && (
        <>
          {/* Backdrop with blur */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          {/* Modal Content */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4 max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="relative flex items-center justify-center mb-6">
                <h2 className="text-2xl font-semibold">Add Debt</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 absolute right-0"
                  onClick={handleCloseModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Form */}
              <form onSubmit={handleAddDebt} className="space-y-4">
                {/* Person Name */}
                <div className="space-y-2">
                  <Label htmlFor="personName">Person Name</Label>
                  <Input
                    id="personName"
                    value={formData.personName}
                    onChange={(e) => setFormData({ ...formData, personName: e.target.value })}
                    placeholder="Enter person's name"
                    required
                  />
                </div>

                {/* Amount */}
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      placeholder="0.00"
                      className="pl-8"
                      required
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Add a note about this debt"
                    rows={3}
                  />
                </div>

                {/* Expected Return Month */}
                <div className="space-y-2">
                  <Label htmlFor="returnMonth">Expected Return Month</Label>
                  <Input
                    id="returnMonth"
                    type="month"
                    value={formData.returnMonth}
                    onChange={(e) => setFormData({ ...formData, returnMonth: e.target.value })}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Select the month you plan to pay back
                  </p>
                </div>

                {/* Form Actions */}
                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" className="flex-1" onClick={handleCloseModal} disabled={loading}>
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? "Adding..." : "Add Debt"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Congratulations Modal */}
      {showCongratulations && settledDebt && (
        <>
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            style={{ backdropFilter: 'blur(12px)' }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[70]">
            <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-2 border-green-500/30 rounded-lg shadow-2xl p-8 mx-4">
              <div className="text-center space-y-4">
                <div className="text-6xl">🎉</div>
                <h2 className="text-3xl font-bold text-green-500">Congratulations!</h2>
                <p className="text-lg">
                  You've successfully paid off your debt to <span className="font-semibold text-secondary">{settledDebt.person_name}</span>!
                </p>
                <div className="text-2xl font-bold text-green-500">
                  ₹{settledDebt.amount.toLocaleString()}
                </div>
                <p className="text-sm text-muted-foreground">
                  This payment has been recorded as an expense on your Expense page. Great job on managing your finances! 💪
                </p>
                <Button
                  onClick={handleCongratulationsClose}
                  className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-6 text-lg"
                  size="lg"
                >
                  Continue
                </Button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Removal Confirmation Modal */}
      {showRemovalConfirmation && settledDebt && (
        <>
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            style={{ backdropFilter: 'blur(12px)' }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-amber-500">
                  <span className="text-2xl">⚠️</span>
                  <h2 className="text-xl font-semibold">Remove Debt Entry?</h2>
                </div>
                <p className="text-muted-foreground">
                  Would you like to remove the debt entry for <span className="font-semibold">{settledDebt.person_name}</span> from your list?
                </p>
                <p className="text-sm text-muted-foreground bg-secondary/20 p-3 rounded-md">
                  💡 <span className="font-semibold">Tip:</span> Removing the entry will clean up your debt list. You can always keep it for your records if you prefer.
                </p>
                <div className="flex gap-3 pt-4">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={handleCancelRemoval}
                  >
                    Keep Entry
                  </Button>
                  <Button
                    className="flex-1 bg-destructive hover:bg-destructive/90"
                    onClick={handleConfirmRemoval}
                  >
                    Remove Entry
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
