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

type Category = "Entertainment" | "Food" | "Productivity" | "Health" | "Others";
type SubscriptionType = "Monthly" | "Yearly";

interface Subscription {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  category: Category;
  subscription_type: SubscriptionType;
  payment_date: string;
  start_date: string;
  cancelled_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

// Helper function to format payment date display
const formatPaymentDate = (subscription: Subscription): string => {
  const paymentDate = new Date(subscription.payment_date);
  const day = paymentDate.getDate();
  
  // Get ordinal suffix (1st, 2nd, 3rd, 4th, etc.)
  const getOrdinalSuffix = (n: number): string => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };
  
  if (subscription.subscription_type === 'Monthly') {
    return `${getOrdinalSuffix(day)} of every month`;
  } else {
    // Yearly - show month abbreviation
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                       'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = monthNames[paymentDate.getMonth()];
    return `${getOrdinalSuffix(day)} ${month} of each year`;
  }
};

// Helper function to format start date display
const formatStartDate = (startDate: string): string => {
  const date = new Date(startDate);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                     'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear();
  return `${month} ${year}`;
};

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = React.useState<Subscription[]>([]);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [subscriptionToDelete, setSubscriptionToDelete] = React.useState<string | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [formData, setFormData] = React.useState({
    name: "",
    amount: "",
    category: "" as Category | "",
    subscriptionType: "Monthly" as SubscriptionType,
    paymentDay: "",
    paymentMonth: "",
    createdYear: new Date().getFullYear().toString(),
    createdMonth: (new Date().getMonth() + 1).toString().padStart(2, '0'),
  });

  // Load subscriptions from Supabase on mount
  const loadSubscriptions = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to view subscriptions");
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .is('cancelled_at', null) // Only load active subscriptions
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setSubscriptions(data || []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load subscriptions");
      console.error('Failed to load subscriptions', e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const handleAddSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.amount || !formData.category || !formData.paymentDay || (formData.subscriptionType === 'Yearly' && !formData.paymentMonth)) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to add subscriptions");
        return;
      }

      // Construct payment_date and start_date based on subscription type
      let paymentDate: string;
      let startDate: string;
      
      if (formData.subscriptionType === 'Monthly') {
        // Monthly: payment day picked, use with created month/year for start
        const year = parseInt(formData.createdYear);
        const month = parseInt(formData.createdMonth);
        const day = parseInt(formData.paymentDay);
        
        // Get actual days in the selected month to avoid invalid dates
        const daysInMonth = new Date(year, month, 0).getDate();
        const effectiveDay = Math.min(day, daysInMonth);
        
        startDate = `${year}-${month.toString().padStart(2, '0')}-${effectiveDay.toString().padStart(2, '0')}`;
        paymentDate = startDate; // Template, day is what matters
      } else {
        // Yearly: payment month and day picked, use with created year for start
        const year = parseInt(formData.createdYear);
        const month = parseInt(formData.paymentMonth);
        const day = parseInt(formData.paymentDay);
        
        // Get actual days in the selected month to avoid invalid dates
        const daysInMonth = new Date(year, month, 0).getDate();
        const effectiveDay = Math.min(day, daysInMonth);
        
        startDate = `${year}-${month.toString().padStart(2, '0')}-${effectiveDay.toString().padStart(2, '0')}`;
        paymentDate = startDate; // Template, month+day matter
      }

      const { error: insertError } = await supabase
        .from('subscriptions')
        .insert([{
          user_id: user.id,
          name: formData.name,
          amount: parseFloat(formData.amount),
          category: formData.category,
          subscription_type: formData.subscriptionType,
          payment_date: paymentDate,
          start_date: startDate,
        }]);

      if (insertError) {
        console.error('Database insert error:', insertError);
        throw new Error(insertError.message || insertError.details || 'Database error');
      }

      // Reload subscriptions
      await loadSubscriptions();
      
      // Dispatch custom event to notify dashboard
      window.dispatchEvent(new Event('subscriptionsUpdated'));
      
      setFormData({ 
        name: "", 
        amount: "", 
        category: "", 
        subscriptionType: "Monthly", 
        paymentDay: "",
        paymentMonth: "",
        createdYear: new Date().getFullYear().toString(),
        createdMonth: (new Date().getMonth() + 1).toString().padStart(2, '0'),
      });
      setIsModalOpen(false);
    } catch (e: any) {
      const errorMessage = e?.message || e?.details || e?.hint || "Failed to add subscription";
      setError(errorMessage);
      console.error('Failed to add subscription - Full error:', e);
      console.error('Error details:', {
        message: e?.message,
        details: e?.details,
        hint: e?.hint,
        code: e?.code
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setFormData({ 
      name: "", 
      amount: "", 
      category: "", 
      subscriptionType: "Monthly", 
      paymentDay: "",
      paymentMonth: "",
      createdYear: new Date().getFullYear().toString(),
      createdMonth: (new Date().getMonth() + 1).toString().padStart(2, '0'),
    });
    setError(null);
  };

  const handleDeleteClick = (subscriptionId: string) => {
    setSubscriptionToDelete(subscriptionId);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!subscriptionToDelete) return;

    setDeleting(true);
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError("You must be logged in to delete subscriptions");
        return;
      }

      // Soft delete: Set cancelled_at timestamp instead of hard deleting
      const { error: deleteError } = await supabase
        .from('subscriptions')
        .update({ cancelled_at: new Date().toISOString() })
        .eq('id', subscriptionToDelete)
        .eq('user_id', user.id); // Security: ensure user owns the subscription

      if (deleteError) {
        console.error('Database delete error:', deleteError);
        throw new Error(deleteError.message || 'Failed to delete subscription');
      }

      // Reload subscriptions
      await loadSubscriptions();
      
      // Dispatch custom event to notify dashboard
      window.dispatchEvent(new Event('subscriptionsUpdated'));
      
      // Close modal
      setDeleteModalOpen(false);
      setSubscriptionToDelete(null);
    } catch (e: any) {
      const errorMessage = e?.message || "Failed to delete subscription";
      setError(errorMessage);
      console.error('Failed to delete subscription:', e);
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteModalOpen(false);
    setSubscriptionToDelete(null);
  };

  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (deleteModalOpen) {
          handleDeleteCancel();
        } else if (isModalOpen) {
          handleCloseModal();
        }
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isModalOpen, deleteModalOpen]);

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Header with back button - Fixed */}
      <div className="relative py-6 px-6 shrink-0">
        <div className="absolute left-0 top-1/2 -translate-y-1/2">
          <Link href="/dashboard">
            <Button size="sm">← Dashboard</Button>
          </Link>
        </div>
        <h1 className="text-3xl font-semibold text-center">Subscriptions</h1>
      </div>

      {/* Error Display */}
      {error && (
        <div className="rounded-lg border border-destructive p-4 text-destructive text-sm mx-6">
          {error}
        </div>
      )}

      {/* Main Content Area - Scrollable */}
      <div className="flex-1 overflow-hidden px-6">
        {loading && subscriptions.length === 0 ? (
          <PageLoader message="Loading subscriptions..." />
        ) : subscriptions.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-center text-muted-foreground text-3xl whitespace-nowrap">
              You don't have any subscriptions active, Please add a subscription if you have any.
            </p>
          </div>
        ) : (
          <div className="h-full overflow-y-auto">
            <div className="rounded-lg border overflow-hidden">
              <div className="overflow-x-auto">
              <table className="w-full table-fixed">
                <colgroup>
                  <col style={{ width: '20%' }} />
                  <col style={{ width: '15%' }} />
                  <col style={{ width: '10%' }} />
                  <col style={{ width: '12%' }} />
                  <col style={{ width: '23%' }} />
                  <col style={{ width: '12%' }} />
                  <col style={{ width: '8%' }} />
                </colgroup>
                <thead className="bg-secondary/30">
                  <tr>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Subscription Name</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Category</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Type</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Live from</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Payment Date</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Amount</th>
                    <th className="px-5 py-4 text-center text-sm font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {subscriptions.map((subscription) => (
                    <tr key={subscription.id} className="border-t hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-4 font-medium truncate">{subscription.name}</td>
                      <td className="px-5 py-4 truncate">{subscription.category}</td>
                      <td className="px-5 py-4 truncate">{subscription.subscription_type}</td>
                      <td className="px-5 py-4 truncate">{formatStartDate(subscription.start_date)}</td>
                      <td className="px-5 py-4 truncate">{formatPaymentDate(subscription)}</td>
                      <td className="px-5 py-4 font-semibold truncate">₹{subscription.amount.toLocaleString()}</td>
                      <td className="px-5 py-4 text-center">
                        {!isModalOpen && !deleteModalOpen && (
                          <button
                            type="button"
                            className="rounded-full inline-flex items-center justify-center transition-colors shadow-sm text-sm font-medium px-3 py-1.5"
                            onClick={() => handleDeleteClick(subscription.id)}
                            aria-label="Delete subscription"
                            style={{ 
                              backgroundColor: '#b91c1c',
                              color: 'white'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#991b1b'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#b91c1c'}
                          >
                            Delete
                          </button>
                        )}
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
      {!isModalOpen && !deleteModalOpen && (
        <div className="flex justify-center py-6 px-6 shrink-0">
          <button
            type="button"
            className="rounded-full bg-secondary text-foreground hover:bg-secondary/80 flex items-center justify-center transition-colors shadow-lg aspect-square"
            onClick={() => setIsModalOpen(true)}
            aria-label="Add subscription"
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
            <Plus className="h-9 w-9" strokeWidth={2} />
          </button>
        </div>
      )}

      {/* Modal Overlay and Popup */}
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
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4">
              {/* Modal Header */}
              <div className="relative flex items-center justify-center mb-6">
                <h2 className="text-2xl font-semibold">New Subscription</h2>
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
              <form onSubmit={handleAddSubscription} className="space-y-4">
                {/* Subscription Name */}
                <div className="space-y-2">
                  <Label htmlFor="name">Subscription Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Netflix, Spotify"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                {/* Category */}
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value: string) => setFormData({ ...formData, category: value as Category })}
                    required
                  >
                    <SelectTrigger id="category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Entertainment">Entertainment</SelectItem>
                      <SelectItem value="Food">Food</SelectItem>
                      <SelectItem value="Productivity">Productivity</SelectItem>
                      <SelectItem value="Health">Health</SelectItem>
                      <SelectItem value="Others">Others</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Subscription Type */}
                <div className="space-y-2">
                  <Label htmlFor="subscriptionType">Subscription Type</Label>
                  <Select
                    value={formData.subscriptionType}
                    onValueChange={(value: string) => setFormData({ ...formData, subscriptionType: value as SubscriptionType })}
                    required
                  >
                    <SelectTrigger id="subscriptionType">
                      <SelectValue placeholder="Select subscription type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Monthly">Monthly</SelectItem>
                      <SelectItem value="Yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Created On */}
                <div className="space-y-2">
                  <Label htmlFor="createdOn">Created On</Label>
                  <div className="flex gap-2">
                    {formData.subscriptionType === 'Monthly' && (
                      <>
                        <Select
                          value={formData.createdMonth}
                          onValueChange={(value: string) => setFormData({ ...formData, createdMonth: value })}
                          required
                        >
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Month" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="01">January</SelectItem>
                            <SelectItem value="02">February</SelectItem>
                            <SelectItem value="03">March</SelectItem>
                            <SelectItem value="04">April</SelectItem>
                            <SelectItem value="05">May</SelectItem>
                            <SelectItem value="06">June</SelectItem>
                            <SelectItem value="07">July</SelectItem>
                            <SelectItem value="08">August</SelectItem>
                            <SelectItem value="09">September</SelectItem>
                            <SelectItem value="10">October</SelectItem>
                            <SelectItem value="11">November</SelectItem>
                            <SelectItem value="12">December</SelectItem>
                          </SelectContent>
                        </Select>
                      </>
                    )}
                    <Select
                      value={formData.createdYear}
                      onValueChange={(value: string) => setFormData({ ...formData, createdYear: value })}
                      required
                    >
                      <SelectTrigger className={formData.subscriptionType === 'Monthly' ? 'flex-1' : ''}>
                        <SelectValue placeholder="Year" />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 10 }, (_, i) => {
                          const year = new Date().getFullYear() - i;
                          return (
                            <SelectItem key={year} value={year.toString()}>
                              {year}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formData.subscriptionType === 'Monthly' 
                      ? 'Select the month and year when this subscription started' 
                      : 'Select the year when this subscription started'}
                  </p>
                </div>

                {/* Payment Date */}
                <div className="space-y-2">
                  <Label htmlFor="paymentDate">Payment Date</Label>
                  <div className="flex gap-2">
                    {formData.subscriptionType === 'Yearly' && (
                      <Select
                        value={formData.paymentMonth}
                        onValueChange={(value: string) => setFormData({ ...formData, paymentMonth: value })}
                        required
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Month" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="01">January</SelectItem>
                          <SelectItem value="02">February</SelectItem>
                          <SelectItem value="03">March</SelectItem>
                          <SelectItem value="04">April</SelectItem>
                          <SelectItem value="05">May</SelectItem>
                          <SelectItem value="06">June</SelectItem>
                          <SelectItem value="07">July</SelectItem>
                          <SelectItem value="08">August</SelectItem>
                          <SelectItem value="09">September</SelectItem>
                          <SelectItem value="10">October</SelectItem>
                          <SelectItem value="11">November</SelectItem>
                          <SelectItem value="12">December</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                    <Select
                      value={formData.paymentDay}
                      onValueChange={(value: string) => setFormData({ ...formData, paymentDay: value })}
                      required
                    >
                      <SelectTrigger className={formData.subscriptionType === 'Yearly' ? 'flex-1' : ''}>
                        <SelectValue placeholder="Day" />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 31 }, (_, i) => {
                          const day = (i + 1).toString();
                          return (
                            <SelectItem key={day} value={day}>
                              {day}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formData.subscriptionType === 'Monthly' 
                      ? 'Select the day of month when payment is deducted' 
                      : 'Select the month and day when payment is deducted annually'}
                  </p>
                </div>

                {/* Amount */}
                <div className="space-y-2">
                  <Label htmlFor="amount">Payment Amount</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                    <Input
                      id="amount"
                      type="number"
                      placeholder="0.00"
                      className="pl-7"
                      step="0.01"
                      min="0"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" className="flex-1" onClick={handleCloseModal} disabled={loading}>
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? "Adding..." : "Add Subscription"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <>
          {/* Backdrop with blur */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleDeleteCancel}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          {/* Modal Content */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4">
              {/* Modal Header */}
              <div className="relative flex items-center justify-center mb-6">
                <h2 className="text-2xl font-semibold">Delete Subscription</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 absolute right-0"
                  onClick={handleDeleteCancel}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Confirmation Message */}
              <div className="mb-6">
                <p className="text-center text-muted-foreground">
                  Are you sure you want to delete this subscription? This action cannot be undone.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  className="flex-1" 
                  onClick={handleDeleteCancel}
                  disabled={deleting}
                >
                  Cancel
                </Button>
                <Button 
                  type="button" 
                  variant="destructive" 
                  className="flex-1" 
                  onClick={handleDeleteConfirm}
                  disabled={deleting}
                >
                  {deleting ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
