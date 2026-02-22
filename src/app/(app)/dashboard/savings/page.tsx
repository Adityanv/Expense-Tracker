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

interface Saving {
  id: string;
  user_id: string;
  goal_name: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
  created_at: string;
  updated_at: string;
}

export default function SavingsPage() {
  const [savings, setSavings] = React.useState<Saving[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [isContributeModalOpen, setIsContributeModalOpen] = React.useState(false);
  const [isExtendModalOpen, setIsExtendModalOpen] = React.useState(false);
  const [selectedSaving, setSelectedSaving] = React.useState<Saving | null>(null);
  const [isCongratulationsModalOpen, setIsCongratulationsModalOpen] = React.useState(false);
  const [isRemovalConfirmModalOpen, setIsRemovalConfirmModalOpen] = React.useState(false);
  const [completedSaving, setCompletedSaving] = React.useState<Saving | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [formData, setFormData] = React.useState({
    goalName: "",
    targetAmount: "",
    targetYear: "",
    targetMonth: "",
  });
  const [contributeAmount, setContributeAmount] = React.useState("");
  const [extendYear, setExtendYear] = React.useState("");
  const [extendMonth, setExtendMonth] = React.useState("");

  // Load savings from Supabase
  const loadSavings = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to view savings");
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('savings')
        .select('*')
        .eq('user_id', user.id)
        .order('target_date', { ascending: true });

      if (fetchError) throw fetchError;
      setSavings(data || []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load savings");
      console.error('Failed to load savings', e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadSavings();
  }, [loadSavings]);

  const handleAddSaving = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!formData.goalName || !formData.targetAmount || !formData.targetYear || !formData.targetMonth) {
        setError("Please fill in all fields");
        return;
      }

      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to add savings");
        return;
      }

      // Set target date to last day of selected month
      const yearNum = parseInt(formData.targetYear, 10);
      const monthNum = parseInt(formData.targetMonth, 10);
      
      // Get last day of month
      const lastDayOfMonth = new Date(yearNum, monthNum, 0).getDate();
      const targetDate = `${formData.targetYear}-${formData.targetMonth.padStart(2, '0')}-${lastDayOfMonth.toString().padStart(2, '0')}`;

      const { error: insertError } = await supabase
        .from('savings')
        .insert([{
          user_id: user.id,
          goal_name: formData.goalName,
          target_amount: parseFloat(formData.targetAmount),
          target_date: targetDate,
        }]);

      if (insertError) {
        console.error('Database insert error:', insertError);
        throw new Error(insertError.message || 'Failed to add saving');
      }

      await loadSavings();
      
      setFormData({ 
        goalName: "", 
        targetAmount: "", 
        targetYear: "",
        targetMonth: "",
      });
      setIsAddModalOpen(false);
      
      // Dispatch event for dashboard
      window.dispatchEvent(new Event('savingsUpdated'));
    } catch (e: any) {
      const errorMessage = e?.message || "Failed to add saving";
      setError(errorMessage);
      console.error('Failed to add saving:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSaving || !contributeAmount) return;

    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowser();
      const amount = parseFloat(contributeAmount);
      const newAmount = selectedSaving.current_amount + amount;

      const { error: updateError } = await supabase
        .from('savings')
        .update({ current_amount: newAmount })
        .eq('id', selectedSaving.id);

      if (updateError) throw updateError;
      
      await loadSavings();
      setIsContributeModalOpen(false);
      setContributeAmount("");
      
      // Check if goal is reached (100% or more)
      const percentageAfterContribution = Math.min(100, Math.round((newAmount / selectedSaving.target_amount) * 100));
      
      if (percentageAfterContribution >= 100) {
        // Goal completed! Show congratulations
        setCompletedSaving({...selectedSaving, current_amount: newAmount});
        setSelectedSaving(null);
        setIsCongratulationsModalOpen(true);
      } else {
        setSelectedSaving(null);
        // Dispatch event for dashboard
        window.dispatchEvent(new Event('savingsUpdated'));
      }
    } catch (e: any) {
      setError(e?.message || "Failed to contribute");
      console.error('Failed to contribute:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleExtend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSaving || !extendYear || !extendMonth) return;

    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowser();
      
      // Set new target date to last day of selected month
      const yearNum = parseInt(extendYear, 10);
      const monthNum = parseInt(extendMonth, 10);
      
      // Get last day of month
      const lastDayOfMonth = new Date(yearNum, monthNum, 0).getDate();
      const newTargetDate = `${extendYear}-${extendMonth.padStart(2, '0')}-${lastDayOfMonth.toString().padStart(2, '0')}`;

      const { error: updateError } = await supabase
        .from('savings')
        .update({ target_date: newTargetDate })
        .eq('id', selectedSaving.id);

      if (updateError) throw updateError;
      
      await loadSavings();
      setIsExtendModalOpen(false);
      setExtendYear("");
      setExtendMonth("");
      setSelectedSaving(null);
      
      // Dispatch event for dashboard
      window.dispatchEvent(new Event('savingsUpdated'));
    } catch (e: any) {
      setError(e?.message || "Failed to extend");
      console.error('Failed to extend:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
    setFormData({ goalName: "", targetAmount: "", targetYear: "", targetMonth: "" });
    setError(null);
  };

  const handleCloseContributeModal = () => {
    setIsContributeModalOpen(false);
    setContributeAmount("");
    setSelectedSaving(null);
    setError(null);
  };

  const handleCloseExtendModal = () => {
    setIsExtendModalOpen(false);
    setExtendYear("");
    setExtendMonth("");
    setSelectedSaving(null);
    setError(null);
  };

  const openContributeModal = (saving: Saving) => {
    setSelectedSaving(saving);
    setIsContributeModalOpen(true);
  };

  const openExtendModal = (saving: Saving) => {
    setSelectedSaving(saving);
    setIsExtendModalOpen(true);
  };

  const formatTargetDate = (dateString: string): string => {
    const date = new Date(dateString);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                       'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
  };

  const getCompletionPercentage = (saving: Saving): number => {
    return Math.min(100, Math.round((saving.current_amount / saving.target_amount) * 100));
  };

  const isTargetPassed = (saving: Saving): boolean => {
    const today = new Date();
    const targetDate = new Date(saving.target_date);
    return today > targetDate && saving.current_amount < saving.target_amount;
  };

  // Get available years (current year + 10 years)
  const getAvailableYears = (): number[] => {
    const currentYear = new Date().getFullYear();
    const years: number[] = [];
    for (let i = 0; i <= 10; i++) {
      years.push(currentYear + i);
    }
    return years;
  };

  // Get available months based on selected year
  const getAvailableMonths = (selectedYear: string): { value: string; label: string }[] => {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1; // 1-indexed
    const yearNum = parseInt(selectedYear, 10);
    
    const months = [
      { value: '1', label: 'January' },
      { value: '2', label: 'February' },
      { value: '3', label: 'March' },
      { value: '4', label: 'April' },
      { value: '5', label: 'May' },
      { value: '6', label: 'June' },
      { value: '7', label: 'July' },
      { value: '8', label: 'August' },
      { value: '9', label: 'September' },
      { value: '10', label: 'October' },
      { value: '11', label: 'November' },
      { value: '12', label: 'December' },
    ];

    // If selected year is current year, filter out past months
    if (yearNum === currentYear) {
      return months.filter(m => parseInt(m.value) >= currentMonth);
    }
    
    return months;
  };

  const handleCloseCongratulations = () => {
    setIsCongratulationsModalOpen(false);
    // Show removal confirmation after congratulations
    setIsRemovalConfirmModalOpen(true);
  };

  const handleConfirmRemoval = async () => {
    if (!completedSaving) return;
    
    setLoading(true);
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in");
        return;
      }
      
      // First, save to completed_savings table
      const { error: insertError } = await supabase
        .from('completed_savings')
        .insert([{
          user_id: user.id,
          goal_name: completedSaving.goal_name,
          saved_amount: completedSaving.current_amount,
          original_target_amount: completedSaving.target_amount,
          original_target_date: completedSaving.target_date,
        }]);

      if (insertError) {
        console.error('Error saving to completed_savings:', insertError);
        throw new Error('Failed to record completed saving');
      }
      
      // Then delete from savings table
      const { error: deleteError } = await supabase
        .from('savings')
        .delete()
        .eq('id', completedSaving.id);

      if (deleteError) throw deleteError;
      
      await loadSavings();
      setIsRemovalConfirmModalOpen(false);
      setCompletedSaving(null);
      
      // Dispatch event for dashboard to update saved total
      window.dispatchEvent(new Event('savingsUpdated'));
    } catch (e: any) {
      setError(e?.message || "Failed to remove completed saving");
      console.error('Failed to remove completed saving:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRemoval = () => {
    setIsRemovalConfirmModalOpen(false);
    setCompletedSaving(null);
    // Still dispatch event to update dashboard
    window.dispatchEvent(new Event('savingsUpdated'));
  };

  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isRemovalConfirmModalOpen) {
          handleCancelRemoval();
        } else if (isCongratulationsModalOpen) {
          handleCloseCongratulations();
        } else if (isExtendModalOpen) {
          handleCloseExtendModal();
        } else if (isContributeModalOpen) {
          handleCloseContributeModal();
        } else if (isAddModalOpen) {
          handleCloseAddModal();
        }
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isAddModalOpen, isContributeModalOpen, isExtendModalOpen, isCongratulationsModalOpen, isRemovalConfirmModalOpen]);

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Header - Fixed */}
      <div className="relative py-6 px-6 shrink-0">
        <div className="absolute left-0 top-1/2 -translate-y-1/2">
          <Link href="/dashboard">
            <Button size="sm">← Dashboard</Button>
          </Link>
        </div>
        <h1 className="text-3xl font-semibold text-center">Savings</h1>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive text-sm mx-6">
          {error}
        </div>
      )}

      {/* Main Content - Scrollable */}
      <div className="flex-1 overflow-hidden px-6">
        {loading && savings.length === 0 ? (
          <PageLoader message="Loading savings..." />
        ) : savings.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-center text-muted-foreground text-3xl whitespace-nowrap">
              You have no savings planned. Start your first saving goal today!
            </p>
          </div>
        ) : (
          <div className="h-full overflow-y-auto pb-4">
            <div className="rounded-lg border overflow-hidden max-w-5xl mx-auto">
              <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary/30">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[22%]">Saving For</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[16%]">Target Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[16%]">Saved Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[18%]">Progress</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[13%]">Target Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold w-[15%]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {savings.map((saving) => (
                  <tr key={saving.id} className="border-t hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium">{saving.goal_name}</td>
                    <td className="px-4 py-3 font-semibold">₹{saving.target_amount.toLocaleString()}</td>
                    <td className="px-4 py-3">₹{saving.current_amount.toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden min-w-[60px]">
                          <div 
                            className="bg-secondary h-full transition-all"
                            style={{ width: `${getCompletionPercentage(saving)}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium whitespace-nowrap">{getCompletionPercentage(saving)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">{formatTargetDate(saving.target_date)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          className="rounded-md inline-flex items-center justify-center transition-colors text-xs font-medium px-2 py-1 bg-secondary text-secondary-foreground hover:bg-secondary/80 whitespace-nowrap"
                          onClick={() => openContributeModal(saving)}
                        >
                          Contribute
                        </button>
                        {isTargetPassed(saving) && (
                          <button
                            type="button"
                            className="rounded-md inline-flex items-center justify-center transition-colors text-xs font-medium px-2 py-1 bg-secondary text-secondary-foreground hover:bg-secondary/80 whitespace-nowrap"
                            onClick={() => openExtendModal(saving)}
                          >
                            Extend
                          </button>
                        )}
                      </div>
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
      {!isAddModalOpen && !isContributeModalOpen && !isExtendModalOpen && !isCongratulationsModalOpen && !isRemovalConfirmModalOpen && (
        <div className="flex justify-center py-6 px-6 shrink-0">
          <button
            type="button"
            className="rounded-full bg-secondary text-foreground hover:bg-secondary/80 flex items-center justify-center transition-colors shadow-lg aspect-square"
            onClick={() => setIsAddModalOpen(true)}
            aria-label="Add saving"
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

      {/* Add Saving Modal */}
      {isAddModalOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseAddModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4 max-h-[90vh] overflow-y-auto">
              <div className="relative flex items-center justify-center mb-6">
                <h2 className="text-2xl font-semibold">Start a Saving</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 absolute right-0"
                  onClick={handleCloseAddModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <form onSubmit={handleAddSaving} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="goalName">What are you planning to save for?</Label>
                  <Input
                    id="goalName"
                    value={formData.goalName}
                    onChange={(e) => setFormData({ ...formData, goalName: e.target.value })}
                    placeholder="e.g., New Car, Vacation, Emergency Fund"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="targetAmount">Amount you want to save</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                    <Input
                      id="targetAmount"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.targetAmount}
                      onChange={(e) => setFormData({ ...formData, targetAmount: e.target.value })}
                      placeholder="0.00"
                      className="pl-8"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>When are you planning to spend?</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="targetYear" className="text-xs text-muted-foreground">Year</Label>
                      <Select
                        value={formData.targetYear}
                        onValueChange={(value) => {
                          setFormData({ ...formData, targetYear: value, targetMonth: "" });
                        }}
                        required
                      >
                        <SelectTrigger id="targetYear">
                          <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                          {getAvailableYears().map((year) => (
                            <SelectItem key={year} value={year.toString()}>
                              {year}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="targetMonth" className="text-xs text-muted-foreground">Month</Label>
                      <Select
                        value={formData.targetMonth}
                        onValueChange={(value) => setFormData({ ...formData, targetMonth: value })}
                        disabled={!formData.targetYear}
                        required
                      >
                        <SelectTrigger id="targetMonth">
                          <SelectValue placeholder="Select month" />
                        </SelectTrigger>
                        <SelectContent>
                          {formData.targetYear && getAvailableMonths(formData.targetYear).map((month) => (
                            <SelectItem key={month.value} value={month.value}>
                              {month.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Select the month you plan to spend this amount
                  </p>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" className="flex-1" onClick={handleCloseAddModal} disabled={loading}>
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? "Adding..." : "Start Saving"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Contribute Modal */}
      {isContributeModalOpen && selectedSaving && (
        <>
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseContributeModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4">
              <div className="relative flex items-center justify-center mb-6">
                <h2 className="text-2xl font-semibold">Contribute</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 absolute right-0"
                  onClick={handleCloseContributeModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="mb-4 p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">Saving for</p>
                <p className="text-lg font-semibold">{selectedSaving.goal_name}</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Progress: ₹{selectedSaving.current_amount.toLocaleString()} / ₹{selectedSaving.target_amount.toLocaleString()}
                </p>
              </div>

              <form onSubmit={handleContribute} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="contributeAmount">Amount to contribute</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                    <Input
                      id="contributeAmount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={contributeAmount}
                      onChange={(e) => setContributeAmount(e.target.value)}
                      placeholder="0.00"
                      className="pl-8"
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button type="button" variant="outline" className="flex-1" onClick={handleCloseContributeModal} disabled={loading}>
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? "Contributing..." : "Contribute"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Extend Modal */}
      {isExtendModalOpen && selectedSaving && (
        <>
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseExtendModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4">
              <div className="relative flex items-center justify-center mb-6">
                <h2 className="text-2xl font-semibold">Extend Target Date</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 absolute right-0"
                  onClick={handleCloseExtendModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="mb-4 p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">Saving for</p>
                <p className="text-lg font-semibold">{selectedSaving.goal_name}</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Current target: {formatTargetDate(selectedSaving.target_date)}
                </p>
              </div>

              <form onSubmit={handleExtend} className="space-y-4">
                <div className="space-y-2">
                  <Label>New target date</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="extendYear" className="text-xs text-muted-foreground">Year</Label>
                      <Select
                        value={extendYear}
                        onValueChange={(value) => {
                          setExtendYear(value);
                          setExtendMonth("");
                        }}
                        required
                      >
                        <SelectTrigger id="extendYear">
                          <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                          {getAvailableYears().map((year) => (
                            <SelectItem key={year} value={year.toString()}>
                              {year}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="extendMonth" className="text-xs text-muted-foreground">Month</Label>
                      <Select
                        value={extendMonth}
                        onValueChange={(value) => setExtendMonth(value)}
                        disabled={!extendYear}
                        required
                      >
                        <SelectTrigger id="extendMonth">
                          <SelectValue placeholder="Select month" />
                        </SelectTrigger>
                        <SelectContent>
                          {extendYear && getAvailableMonths(extendYear).map((month) => (
                            <SelectItem key={month.value} value={month.value}>
                              {month.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Select a future month to extend your saving goal
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button type="button" variant="outline" className="flex-1" onClick={handleCloseExtendModal} disabled={loading}>
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? "Extending..." : "Extend"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Congratulations Modal */}
      {isCongratulationsModalOpen && completedSaving && (
        <>
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[80]"
            style={{ backdropFilter: 'blur(12px)' }}
          />

          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg z-[90]">
            <div className="bg-background border rounded-lg shadow-2xl p-8 mx-4 text-center">
              {/* Celebration Icon */}
              <div className="mb-6 flex justify-center">
                <div className="rounded-full bg-secondary/20 p-6">
                  <svg className="w-16 h-16 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              
              <h2 className="text-3xl font-bold mb-4">🎉 Congratulations! 🎉</h2>
              
              <div className="space-y-3 mb-6">
                <p className="text-lg">
                  You've successfully reached your saving goal!
                </p>
                <div className="p-4 bg-secondary/10 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Completed Goal</p>
                  <p className="text-xl font-semibold">{completedSaving.goal_name}</p>
                  <p className="text-2xl font-bold text-secondary mt-2">
                    ₹{completedSaving.target_amount.toLocaleString()}
                  </p>
                </div>
                <p className="text-muted-foreground">
                  You've worked hard to save this amount. Great job!
                </p>
              </div>

              <Button
                onClick={handleCloseCongratulations}
                className="w-full py-6 text-lg"
                size="lg"
              >
                Continue
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Removal Confirmation Modal */}
      {isRemovalConfirmModalOpen && completedSaving && (
        <>
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[80]"
            style={{ backdropFilter: 'blur(12px)' }}
          />

          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[90]">
            <div className="bg-background border rounded-lg shadow-2xl p-6 mx-4">
              <div className="text-center mb-6">
                <div className="mb-4 flex justify-center">
                  <div className="rounded-full bg-secondary/20 p-4">
                    <svg className="w-12 h-12 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <h2 className="text-2xl font-bold mb-3">Goal Accomplished!</h2>
                <p className="text-muted-foreground mb-4">
                  Since you've reached your goal, this saving entry will be removed from your active savings list.
                </p>
                <div className="p-3 bg-muted rounded-lg mb-4">
                  <p className="text-sm">
                    The total saved amount <span className="font-semibold">(₹{completedSaving.target_amount.toLocaleString()})</span> will be added to your "Saved" widget on the dashboard.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={handleCancelRemoval}
                >
                  Keep Entry
                </Button>
                <Button
                  onClick={handleConfirmRemoval}
                  className="flex-1"
                  disabled={loading}
                >
                  {loading ? "Removing..." : "Remove Entry"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
