"use client";

import * as React from "react";
import Link from "next/link";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, X } from "lucide-react";
import { PageLoader } from "@/components/ui/loading-spinner";

// Income types/categories
const INCOME_TYPES = [
  "Salary",
  "Freelance",
  "Business",
  "Investment Returns",
  "Dividends",
  "Interest",
  "Rental Income",
  "Bonus",
  "Commission",
  "Gifts",
  "Side Hustle",
  "Pension",
  "Other"
];

interface Income {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  source: string | null;
  occurred_on: string;
  is_recurring: boolean;
  recurring_day: number | null;
  created_at: string;
}

export default function IncomePage() {
  const [incomes, setIncomes] = React.useState<Income[]>([]);
  const [availableMonths, setAvailableMonths] = React.useState<string[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [hasSetupIncome, setHasSetupIncome] = React.useState<boolean | null>(null);
  const [currentMonth, setCurrentMonth] = React.useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  
  const [formData, setFormData] = React.useState({
    amount: "",
    source: "",
    is_recurring: false,
  });

  // Check if user has ever set up income
  const checkIncomeSetup = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { count } = await supabase
        .from('incomes')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);

      setHasSetupIncome((count ?? 0) > 0);
    } catch (e: any) {
      console.error('Failed to check income setup:', e);
    }
  }, []);

  // Load available months (only past and current months with data)
  const loadAvailableMonths = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data, error } = await supabase
        .from('incomes')
        .select('occurred_on')
        .eq('user_id', user.id);

      if (error) throw error;
      
      if (data) {
        const months = new Set<string>();
        const now = new Date();
        const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        
        data.forEach((income) => {
          const date = new Date(income.occurred_on);
          const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          // Only add past and current months
          if (monthKey <= currentKey) {
            months.add(monthKey);
          }
        });
        
        // Always include current month
        months.add(currentKey);
        
        setAvailableMonths(Array.from(months).sort().reverse());
      }
    } catch (e: any) {
      console.error('Failed to load available months:', e);
    }
  }, []);

  // Load incomes for current month
  const loadIncomes = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to view incomes");
        return;
      }

      const [year, month] = currentMonth.split('-');
      const firstDay = `${year}-${month}-01`;
      const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate();
      const endDay = `${year}-${month}-${lastDay}`;

      const { data, error } = await supabase
        .from('incomes')
        .select('*')
        .eq('user_id', user.id)
        .gte('occurred_on', firstDay)
        .lte('occurred_on', endDay)
        .order('occurred_on', { ascending: false });

      if (error) throw error;

      setIncomes(data || []);
      
      if (data && data.length > 0) {
        setHasSetupIncome(true);
      }
    } catch (e: any) {
      setError(e?.message || "Failed to load incomes");
      console.error('Failed to load incomes:', e);
    } finally {
      setLoading(false);
    }
  }, [currentMonth]);

  React.useEffect(() => {
    checkIncomeSetup();
    loadAvailableMonths();
    loadIncomes();
  }, [checkIncomeSetup, loadAvailableMonths, loadIncomes]);

  const handleAddIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!formData.amount || !formData.source) {
        setError("Please fill in all required fields");
        return;
      }

      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to add income");
        return;
      }

      // Use current date
      const now = new Date();
      const occurredOn = now.toISOString().split('T')[0];

      const incomeData: any = {
        user_id: user.id,
        amount: parseFloat(formData.amount),
        source: formData.source,
        occurred_on: occurredOn,
        is_recurring: formData.is_recurring,
      };

      // If recurring, set the recurring_day
      if (formData.is_recurring) {
        const day = now.getDate();
        incomeData.recurring_day = day;
      }

      const { error: insertError } = await supabase
        .from('incomes')
        .insert([incomeData]);

      if (insertError) {
        console.error('Database insert error:', insertError);
        throw new Error(insertError.message || 'Failed to add income');
      }

      await loadIncomes();
      await loadAvailableMonths();
      setHasSetupIncome(true);
      
      setFormData({
        amount: "",
        source: "",
        is_recurring: false,
      });
      setIsAddModalOpen(false);
      
      window.dispatchEvent(new Event('incomesUpdated'));
    } catch (e: any) {
      const errorMessage = e?.message || "Failed to add income";
      setError(errorMessage);
      console.error('Failed to add income:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteIncome = async (id: string) => {
    if (!confirm("Are you sure you want to delete this income?")) return;

    try {
      const supabase = createSupabaseBrowser();
      const { error } = await supabase
        .from('incomes')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      await loadIncomes();
      await loadAvailableMonths();
      await checkIncomeSetup();
      window.dispatchEvent(new Event('incomesUpdated'));
    } catch (e: any) {
      setError(e?.message || "Failed to delete income");
      console.error('Failed to delete income:', e);
    }
  };

  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
    setFormData({
      amount: "",
      source: "",
      is_recurring: false,
    });
    setError(null);
  };

  const getTotalIncome = () => {
    return incomes.reduce((sum, income) => sum + income.amount, 0);
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString()}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${date.getDate()} ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
  };

  const getMonthName = () => {
    const [year, month] = currentMonth.split('-');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${monthNames[parseInt(month) - 1]} ${year}`;
  };

  // Handle ESC key
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isAddModalOpen) {
        handleCloseAddModal();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isAddModalOpen]);

  // Render Add Income Modal (shared between setup and normal views)
  const renderAddModal = () => (
    <>
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
        onClick={handleCloseAddModal}
        style={{ backdropFilter: 'blur(12px)' }}
      />

      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[70]">
        <div className="bg-background border rounded-lg shadow-lg p-6 mx-4">
          <div className="relative flex items-center justify-center mb-6">
            <h2 className="text-2xl font-semibold">Add Income</h2>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 absolute right-0"
              onClick={handleCloseAddModal}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <form onSubmit={handleAddIncome} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount *</Label>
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
              <Label htmlFor="source">Income Type *</Label>
              <Select
                value={formData.source}
                onValueChange={(value) => setFormData({ ...formData, source: value })}
                required
              >
                <SelectTrigger id="source">
                  <SelectValue placeholder="Select income type" />
                </SelectTrigger>
                <SelectContent>
                  {INCOME_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label className="text-sm font-semibold">Income Frequency *</Label>
              <div className="grid grid-cols-1 gap-3">
                <label
                  htmlFor="one-time-income"
                  className="flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all hover:border-secondary/50 hover:bg-secondary/5"
                  style={{
                    borderColor: !formData.is_recurring ? 'hsl(var(--secondary))' : 'hsl(var(--border))',
                    backgroundColor: !formData.is_recurring ? 'hsl(var(--secondary) / 0.1)' : 'transparent'
                  }}
                >
                  <input
                    type="checkbox"
                    id="one-time-income"
                    checked={!formData.is_recurring}
                    onChange={() => setFormData({ ...formData, is_recurring: false })}
                    className="h-5 w-5 rounded border-2 cursor-pointer accent-secondary"
                  />
                  <div className="flex flex-col">
                    <span className="font-medium text-sm">One-time Income</span>
                    <span className="text-xs text-muted-foreground">This income occurs only once</span>
                  </div>
                </label>
                
                <label
                  htmlFor="recurring-income"
                  className="flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all hover:border-secondary/50 hover:bg-secondary/5"
                  style={{
                    borderColor: formData.is_recurring ? 'hsl(var(--secondary))' : 'hsl(var(--border))',
                    backgroundColor: formData.is_recurring ? 'hsl(var(--secondary) / 0.1)' : 'transparent'
                  }}
                >
                  <input
                    type="checkbox"
                    id="recurring-income"
                    checked={formData.is_recurring}
                    onChange={() => setFormData({ ...formData, is_recurring: true })}
                    className="h-5 w-5 rounded border-2 cursor-pointer accent-secondary"
                  />
                  <div className="flex flex-col">
                    <span className="font-medium text-sm">Recurring Income</span>
                    <span className="text-xs text-muted-foreground">Automatically repeats every month</span>
                  </div>
                </label>
              </div>
            </div>

            {error && <div className="text-sm text-destructive">{error}</div>}

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" className="flex-1" onClick={handleCloseAddModal} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-secondary hover:bg-secondary/80" disabled={loading}>
                {loading ? "Adding..." : "Add Income"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );

  // Show setup screen if no income ever recorded
  if (hasSetupIncome === false) {
    return (
      <div className="grid gap-6 p-6">
        <div className="relative py-6">
          <div className="absolute left-0 top-1/2 -translate-y-1/2">
            <Link href="/dashboard">
              <Button size="sm">← Dashboard</Button>
            </Link>
          </div>
          <h1 className="text-3xl font-semibold text-center">Income</h1>
        </div>

        <div className="rounded-lg border p-12">
          <div className="flex flex-col items-center justify-center min-h-[400px] space-y-6 max-w-2xl mx-auto">
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-bold">Track Your Income</h2>
              <p className="text-lg text-muted-foreground">
                You haven't set up your income tracking yet. Start by adding your first income source to get a complete picture of your finances.
              </p>
              <p className="text-muted-foreground">
                Record salary, freelance work, investments, and other income sources. Mark recurring income to automatically track it every month.
              </p>
            </div>
            <Button 
              size="lg" 
              className="mt-4 bg-secondary hover:bg-secondary/80"
              onClick={() => setIsAddModalOpen(true)}
            >
              Set Up Income
            </Button>
          </div>
        </div>

        {isAddModalOpen && renderAddModal()}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Header - Fixed */}
      <div className="relative py-6 px-6 shrink-0">
        <div className="absolute left-0 top-1/2 -translate-y-1/2">
          <Link href="/dashboard">
            <Button size="sm">← Dashboard</Button>
          </Link>
        </div>
        <h1 className="text-3xl font-semibold text-center">Income</h1>
      </div>

      {/* Month Selector and Add Button - Fixed */}
      <div className="flex items-center justify-between px-6 pb-4 shrink-0">
        <div className="flex items-center gap-4">
          <Label htmlFor="month-select">Month:</Label>
          <Select value={currentMonth} onValueChange={setCurrentMonth}>
            <SelectTrigger id="month-select" className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableMonths.length === 0 ? (
                <SelectItem value={currentMonth}>{getMonthName()}</SelectItem>
              ) : (
                availableMonths.map((month) => {
                  const [year, monthNum] = month.split('-');
                  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                  const monthName = `${monthNames[parseInt(monthNum) - 1]} ${year}`;
                  return (
                    <SelectItem key={month} value={month}>
                      {monthName}
                    </SelectItem>
                  );
                })
              )}
            </SelectContent>
          </Select>
        </div>
        
        <Button
          onClick={() => setIsAddModalOpen(true)}
          size="icon"
          className="rounded-full bg-secondary hover:bg-secondary/80 h-12 w-12"
        >
          <Plus className="h-5 w-5" />
        </Button>
      </div>

      {error && <div className="text-sm text-destructive border border-destructive rounded-md p-3 mx-6">{error}</div>}

      {/* Main Content - Scrollable */}
      <div className="flex-1 overflow-hidden px-6">
        {loading ? (
          <PageLoader message="Loading incomes..." />
        ) : incomes.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-center text-muted-foreground text-2xl">
              No income recorded for {getMonthName()}
            </p>
          </div>
        ) : (
          <div className="h-full overflow-y-auto pb-4">
            <div className="rounded-lg border overflow-hidden max-w-5xl mx-auto">
              <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary/30">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[18%]">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[25%]">Source</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[20%]">Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[20%]">Type</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[17%]">Action</th>
                </tr>
              </thead>
              <tbody>
                {incomes.map((income) => (
                  <tr key={income.id} className="border-t hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">{formatDate(income.occurred_on)}</td>
                    <td className="px-4 py-3 font-medium">{income.source || 'Unknown'}</td>
                    <td className="px-4 py-3 font-semibold">{formatCurrency(income.amount)}</td>
                    <td className="px-4 py-3">
                      {income.is_recurring ? (
                        <span className="text-xs bg-secondary/20 text-secondary-foreground px-2 py-1 rounded">
                          Recurring
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">One-time</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDeleteIncome(income.id)}
                        className="text-destructive hover:text-destructive/80 text-sm font-medium"
                      >
                        Delete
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

      {/* Total income card - Fixed at bottom */}
      {incomes.length > 0 && (
        <div className="rounded-lg border p-6 bg-secondary/10 mx-6 mb-6 shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Total Income</p>
              <p className="text-3xl font-bold">{formatCurrency(getTotalIncome())}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">{incomes.length} income source{incomes.length !== 1 ? 's' : ''}</p>
              <p className="text-xs text-muted-foreground mt-1">{getMonthName()}</p>
            </div>
          </div>
        </div>
      )}

      {isAddModalOpen && renderAddModal()}
    </div>
  );
}
