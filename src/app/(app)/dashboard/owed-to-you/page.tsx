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

export default function OwedToYouPage() {
  const [debts, setDebts] = React.useState<Debt[]>([]);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [showCelebration, setShowCelebration] = React.useState(false);
  const [showRemovalConfirm, setShowRemovalConfirm] = React.useState(false);
  const [receivedDebt, setReceivedDebt] = React.useState<Debt | null>(null);
  const [formData, setFormData] = React.useState({
    personName: "",
    amount: "",
    description: "",
    returnMonth: new Date().toISOString().slice(0, 7),
  });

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
        .eq('type', 'owed_to_me')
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

      const [year, month] = formData.returnMonth.split('-');
      const lastDayOfMonth = new Date(parseInt(year), parseInt(month), 0).getDate();
      const expectedReturnDate = `${year}-${month}-${lastDayOfMonth.toString().padStart(2, '0')}`;

      const { error: insertError } = await supabase
        .from('debts')
        .insert([{
          user_id: user.id,
          type: 'owed_to_me',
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
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("User not authenticated");
        return;
      }
      
      // If marking as settled (debt received)
      if (!currentSettled) {
        // Find the debt being settled
        const debt = debts.find(d => d.id === debtId);
        if (!debt) {
          setError("Debt not found");
          return;
        }
        
        // Mark debt as settled
        const { error: updateError } = await supabase
          .from('debts')
          .update({ is_settled: true })
          .eq('id', debtId);

        if (updateError) throw updateError;
        
        // Create income entry for the repayment
        const today = new Date().toISOString().split('T')[0];
        const { error: incomeError } = await supabase
          .from('incomes')
          .insert([{
            user_id: user.id,
            amount: debt.amount,
            source: `Debt Repayment - ${debt.person_name}`,
            category_id: 'Debt Repayment',
            occurred_on: today,
            description: `Debt repayment from ${debt.person_name}${debt.description ? ` - ${debt.description}` : ''}`,
            is_recurring: false,
          }]);
        
        if (incomeError) {
          console.error('Failed to create income entry:', incomeError);
          // Don't throw - settlement succeeded even if income failed
        }
        
        await loadDebts();
        
        // Show celebration modal
        setReceivedDebt(debt);
        setShowCelebration(true);
        
        // Dispatch event to update dashboard
        window.dispatchEvent(new Event('incomeUpdated'));
      } else {
        // Unmarking as settled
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
    }
  };
  
  const handleCelebrationClose = () => {
    setShowCelebration(false);
    setShowRemovalConfirm(true);
  };
  
  const handleConfirmRemoval = async () => {
    if (!receivedDebt) return;
    
    try {
      const supabase = createSupabaseBrowser();
      
      // Delete the debt entry
      const { error: deleteError } = await supabase
        .from('debts')
        .delete()
        .eq('id', receivedDebt.id);
      
      if (deleteError) throw deleteError;
      
      setShowRemovalConfirm(false);
      setReceivedDebt(null);
      await loadDebts();
    } catch (e: any) {
      console.error('Failed to delete debt:', e);
      setError(e?.message || "Failed to remove debt");
    }
  };
  
  const handleCancelRemoval = () => {
    setShowRemovalConfirm(false);
    setReceivedDebt(null);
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
        <h1 className="text-3xl font-semibold text-center">Owed to You</h1>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive text-sm mx-6">
          {error}
        </div>
      )}

      {/* Main Content - Scrollable */}
      <div className="flex-1 overflow-hidden px-6">
        {loading && debts.length === 0 ? (
          <PageLoader message="Loading debts..." />
        ) : debts.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-center text-muted-foreground text-3xl whitespace-nowrap">
              Nobody owes you money. Add an entry if someone borrowed money from you.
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
                  <th className="px-5 py-4 text-center text-sm font-semibold">Received</th>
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
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4 max-h-[90vh] overflow-y-auto">
              <div className="relative flex items-center justify-center mb-6">
                <h2 className="text-2xl font-semibold">Add Receivable</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 absolute right-0"
                  onClick={handleCloseModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <form onSubmit={handleAddDebt} className="space-y-4">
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

                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Add a note about this receivable"
                    rows={3}
                  />
                </div>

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
                    Select the month you expect to receive payment
                  </p>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" className="flex-1" onClick={handleCloseModal} disabled={loading}>
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? "Adding..." : "Add Receivable"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Celebration Modal - Money Received */}
      {showCelebration && receivedDebt && (
        <>
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            style={{ backdropFilter: 'blur(12px)' }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[70]">
            <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-2 border-green-500/30 rounded-lg shadow-2xl p-8 mx-4">
              <div className="text-center space-y-4">
                <div className="text-6xl">💰</div>
                <h2 className="text-3xl font-bold text-green-500">Great News!</h2>
                <p className="text-lg">
                  <span className="font-semibold text-secondary">{receivedDebt.person_name}</span> paid you back!
                </p>
                <div className="text-2xl font-bold text-green-500">
                  ₹{receivedDebt.amount.toLocaleString()}
                </div>
                <p className="text-sm text-muted-foreground">
                  This money has been added to your income and is now part of your available balance for allocations! 💪
                </p>
                <div className="flex gap-3 pt-4">
                  <Link href="/dashboard/available" className="flex-1">
                    <Button className="w-full bg-blue-500 hover:bg-blue-600 text-white">
                      Go to Available Page
                    </Button>
                  </Link>
                  <Button
                    onClick={handleCelebrationClose}
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                  >
                    Continue
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Removal Confirmation Modal */}
      {showRemovalConfirm && receivedDebt && (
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
                  <span className="font-semibold">{receivedDebt.person_name}</span> has paid you back.
                  Would you like to remove this entry from your list?
                </p>
                <p className="text-sm text-muted-foreground bg-secondary/20 p-3 rounded-md">
                  💡 <span className="font-semibold">Note:</span> The payment has been recorded as income on your Income page.
                  You can keep this entry for your records or remove it to clean up your list.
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
