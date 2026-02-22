"use client";

import * as React from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { ChevronRight, ChevronLeft, X } from "lucide-react";
import Link from "next/link";

type Range = "month" | "year" | "all";

type Point = { x: number; y: number };
type LabeledPoint = { label: string; y: number };

function getDateBounds(range: Range) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (range === "month") {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return { start, end };
  }
  if (range === "year") {
    const start = new Date(today.getFullYear(), 0, 1);
    const end = new Date(today.getFullYear(), 11, 31);
    return { start, end };
  }
  return { start: null as Date | null, end: null as Date | null };
}

async function fetchExpensesTotal(range: Range) {
  const supabase = createSupabaseBrowser();
  const { start, end } = getDateBounds(range);
  let query = supabase.from("expenses").select("amount, occurred_on");
  if (start) query = query.gte("occurred_on", start.toISOString().slice(0, 10));
  if (end) query = query.lte("occurred_on", end.toISOString().slice(0, 10));
  const { data, error } = await query;
  if (error) throw error;
  const total = (data ?? []).reduce((sum, r: any) => sum + Number(r.amount || 0), 0);
  return { total, rows: data ?? [] };
}

async function fetchIncomesTotal(range: Range) {
  const supabase = createSupabaseBrowser();
  const { start, end } = getDateBounds(range);
  let query = supabase.from("incomes").select("amount, occurred_on");
  if (start) query = query.gte("occurred_on", start.toISOString().slice(0, 10));
  if (end) query = query.lte("occurred_on", end.toISOString().slice(0, 10));
  const { data, error } = await query;
  if (error) throw error;
  const total = (data ?? []).reduce((sum, r: any) => sum + Number(r.amount || 0), 0);
  return { total, rows: data ?? [] };
}

function buildSeries(rows: any[], range: Range): LabeledPoint[] {
  // Map key -> total
  const map = new Map<string, number>();
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

  for (const r of rows) {
    const date = new Date(String(r.occurred_on));
    const key = range === "month" ? ymd(date) : ym(date);
    map.set(key, (map.get(key) ?? 0) + Number(r.amount || 0));
  }

  if (range === "month") {
    // Only include days that have data for current month
    const keys = Array.from(map.keys()).sort();
    return keys.map((k) => ({ label: k.slice(8, 10), y: map.get(k) ?? 0 }));
  }
  if (range === "year") {
    // Current year, include only months with data
    const keys = Array.from(map.keys())
      .filter((k) => k.startsWith(String(new Date().getFullYear())))
      .sort();
    return keys.map((k) => ({ label: k.slice(5, 7), y: map.get(k) ?? 0 }));
  }
  // All time: group by YYYY-MM, include only months with data
  const keys = Array.from(map.keys()).sort();
  return keys.map((k) => ({ label: k, y: map.get(k) ?? 0 }));
}

function MiniLineChart({ points, xLabels }: { points: LabeledPoint[]; xLabels: string[] }) {
  const width = 900; // ~3x
  const height = 360; // ~3x
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 36;

  const ys = points.map((p) => p.y);
  const maxY = ys.length ? Math.max(...ys) : 1;
  const minY = 0;
  const n = points.length;
  const scaleX = (i: number) => padL + (n <= 1 ? 0 : (i / (n - 1)) * (width - padL - padR));
  const scaleY = (y: number) => height - padB - ((y - minY) / (maxY - minY || 1)) * (height - padT - padB);
  const d = points.length
    ? points.map((p, idx) => `${idx === 0 ? "M" : "L"}${scaleX(idx)},${scaleY(p.y)}`).join(" ")
    : `M${padL},${height - padB} L${width - padR},${height - padB}`;

  // area under the line gradient path
  const x0 = n > 0 ? scaleX(0) : padL;
  const xLast = n > 0 ? scaleX(n - 1) : width - padR;
  const areaD = n > 0 ? `M${x0},${height - padB} ` + points.map((p, idx) => `L${scaleX(idx)},${scaleY(p.y)}`).join(" ") + ` L${xLast},${height - padB} Z` : "";

  // y-axis ticks: 0, mid, max
  const yTicks = [0, Math.round(maxY / 2), maxY];

  const uid = React.useId();
  const gradId = `${uid}-grad`;

  const sec = 'var(--secondary)';
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[360px]">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sec} stopOpacity="0.28" />
          <stop offset="100%" stopColor={sec} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Area gradient under the line (drawn first) */}
      {areaD && <path d={areaD} fill={`url(#${gradId})`} />}

      {/* Axes (explicit black as requested) */}
      <line x1={padL} y1={height - padB} x2={width - padR} y2={height - padB} stroke="#000" strokeWidth={1.75} />
      <line x1={padL} y1={padT} x2={padL} y2={height - padB} stroke="#000" strokeWidth={1.75} />

      {/* Y ticks */}
      {yTicks.map((t, i) => (
        <g key={`y-${i}`}>
          <line x1={padL} x2={width - padR} y1={scaleY(t)} y2={scaleY(t)} stroke={sec} strokeWidth={1} style={{ opacity: 0.6 }} />
          <text x={padL - 8} y={scaleY(t)} textAnchor="end" dominantBaseline="middle" fill={sec} className="text-[12px] font-medium">
            ₹{t.toLocaleString()}
          </text>
        </g>
      ))}

      {/* X labels */}
      {xLabels.map((lab, i) => (
        <text key={`x-${i}`} x={scaleX(i)} y={height - padB + 16} textAnchor="middle" fill={sec} className="text-[12px] font-medium">
          {lab}
        </text>
      ))}

      {/* Line */}
      <path d={d} fill="none" className="stroke-[3]" stroke={sec} strokeLinecap="round" opacity={0.95} />
    </svg>
  );
}

interface Subscription {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  category: string;
  subscription_type: string;
  payment_date: string;
  start_date: string;
  cancelled_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface Debt {
  id: string;
  person_name: string;
  amount: number;
  description: string | null;
  expected_return_date: string;
  is_settled: boolean;
}

interface Saving {
  id: string;
  goal_name: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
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

export function DashboardOverview() {
  const [range, setRange] = React.useState<Range>("month");
  const [mode, setMode] = React.useState<"expense" | "income">("expense");
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [expenseTotal, setExpenseTotal] = React.useState<number>(0);
  const [expenseSeries, setExpenseSeries] = React.useState<LabeledPoint[]>([]);
  const [incomeTotal, setIncomeTotal] = React.useState<number>(0);
  const [incomeSeries, setIncomeSeries] = React.useState<LabeledPoint[]>([]);
  const [subscriptionTotal, setSubscriptionTotal] = React.useState<number>(0);
  const [subscriptionsModalOpen, setSubscriptionsModalOpen] = React.useState(false);
  const [subscriptions, setSubscriptions] = React.useState<Subscription[]>([]);
  const [subscriptionsLoading, setSubscriptionsLoading] = React.useState(false);
  const [owedByMeTotal, setOwedByMeTotal] = React.useState<number>(0);
  const [owedByMeCount, setOwedByMeCount] = React.useState<number>(0);
  const [owedByMeModalOpen, setOwedByMeModalOpen] = React.useState(false);
  const [owedByMeDebts, setOwedByMeDebts] = React.useState<Debt[]>([]);
  const [owedToMeTotal, setOwedToMeTotal] = React.useState<number>(0);
  const [owedToMeCount, setOwedToMeCount] = React.useState<number>(0);
  const [owedToMeModalOpen, setOwedToMeModalOpen] = React.useState(false);
  const [owedToMeDebts, setOwedToMeDebts] = React.useState<Debt[]>([]);
  const [savings, setSavings] = React.useState<Saving[]>([]);
  const [savingsModalOpen, setSavingsModalOpen] = React.useState(false);
  const [savedTotal, setSavedTotal] = React.useState<number>(0);
  const [incomeModalOpen, setIncomeModalOpen] = React.useState(false);
  const [incomeDetails, setIncomeDetails] = React.useState<any[]>([]);
  const [expenseModalOpen, setExpenseModalOpen] = React.useState(false);
  const [expenseDetails, setExpenseDetails] = React.useState<any[]>([]);
  const [availableModalOpen, setAvailableModalOpen] = React.useState(false);
  const [allocationDetails, setAllocationDetails] = React.useState<any>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [e, i] = await Promise.all([
        fetchExpensesTotal(range),
        fetchIncomesTotal(range),
      ]);
      setExpenseTotal(e.total);
      setExpenseSeries(buildSeries(e.rows, range));
      setIncomeTotal(i.total);
      setIncomeSeries(buildSeries(i.rows, range));
    } catch (e: any) {
      setError(e?.message ?? "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [range]);

  React.useEffect(() => {
    load();
  }, [load]);

  // Load subscription total from Supabase based on range
  const loadSubscriptionsTotal = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data, error: fetchError } = await supabase
        .from('subscriptions')
        .select('amount, subscription_type, payment_date, start_date, cancelled_at')
        .eq('user_id', user.id);

      if (fetchError) throw fetchError;
      
      const now = new Date();
      const currentDay = now.getDate();
      const currentMonth = now.getMonth(); // 0-indexed
      const currentYear = now.getFullYear();
      
      let total = 0;
      
      (data || []).forEach((sub) => {
        const paymentDate = new Date(sub.payment_date);
        const startDate = new Date(sub.start_date);
        const paymentDay = paymentDate.getDate();
        const paymentMonth = paymentDate.getMonth();
        
        const startYear = startDate.getFullYear();
        const startMonth = startDate.getMonth();
        
        const amount = Number(sub.amount);
        
        // Determine effective "end date" for counting payments
        // If cancelled, use cancellation date; otherwise use current date
        const endDate = sub.cancelled_at ? new Date(sub.cancelled_at) : now;
        const endDay = endDate.getDate();
        const endMonth = endDate.getMonth();
        const endYear = endDate.getFullYear();
        
        // Helper function to get effective payment day for a given month/year
        const getEffectivePaymentDay = (year: number, month: number): number => {
          const daysInMonth = new Date(year, month + 1, 0).getDate();
          return Math.min(paymentDay, daysInMonth);
        };
        
        if (range === 'month') {
          // For current month only
          // Check if subscription was active (started before or during current month)
          if (startYear > currentYear || (startYear === currentYear && startMonth > currentMonth)) {
            return; // Not yet started
          }
          
          // Check if subscription was still active in current month
          if (endYear < currentYear || (endYear === currentYear && endMonth < currentMonth)) {
            return; // Already cancelled before this month
          }
          
          if (sub.subscription_type === 'Monthly') {
            // Monthly: include if payment day has passed this month AND before cancellation
            const effectiveDay = getEffectivePaymentDay(currentYear, currentMonth);
            const paymentDateThisMonth = new Date(currentYear, currentMonth, effectiveDay);
            
            if (effectiveDay <= currentDay && paymentDateThisMonth <= endDate) {
              total += amount;
            }
          } else {
            // Yearly: check if payment occurred this month AND before cancellation
            if (paymentMonth === currentMonth) {
              const effectiveDay = getEffectivePaymentDay(currentYear, paymentMonth);
              const paymentDateThisYear = new Date(currentYear, paymentMonth, effectiveDay);
              
              if (effectiveDay <= currentDay && paymentDateThisYear <= endDate) {
                // Check if payment anniversary happened (year >= start year)
                const yearsSinceStart = currentYear - startYear;
                if (yearsSinceStart >= 0) {
                  total += amount;
                }
              }
            }
          }
        } else if (range === 'year') {
          // For current year
          if (sub.subscription_type === 'Monthly') {
            // Count monthly payments that occurred this year AND before cancellation
            let monthsToCount = 0;
            for (let m = 0; m <= currentMonth; m++) {
              // Check if subscription was active in month m
              if (startYear < currentYear || (startYear === currentYear && startMonth <= m)) {
                const effectiveDay = getEffectivePaymentDay(currentYear, m);
                const paymentDateThisMonth = new Date(currentYear, m, effectiveDay);
                
                // Count if payment occurred AND before cancellation
                if ((m < currentMonth || (m === currentMonth && effectiveDay <= currentDay)) 
                    && paymentDateThisMonth <= endDate) {
                  monthsToCount++;
                }
              }
            }
            total += amount * monthsToCount;
          } else {
            // Yearly: check if annual payment occurred this year AND before cancellation
            if (startYear <= currentYear) {
              const effectiveDay = getEffectivePaymentDay(currentYear, paymentMonth);
              // Check if payment date has passed this year
              const paymentDateThisYear = new Date(currentYear, paymentMonth, effectiveDay);
              if (paymentDateThisYear <= now && paymentDateThisYear <= endDate) {
                total += amount;
              }
            }
          }
        } else {
          // 'all' - calculate from subscription start to endDate (cancelled or now)
          if (sub.subscription_type === 'Monthly') {
            // Count all monthly payments from start to endDate
            let occurrences = 0;
            
            // Iterate through each month from start to end
            let year = startYear;
            let month = startMonth;
            
            while (year < endYear || (year === endYear && month <= endMonth)) {
              const effectiveDay = getEffectivePaymentDay(year, month);
              const paymentDateThisMonth = new Date(year, month, effectiveDay);
              
              // Include this month's payment if:
              // - Payment date is before or equal to endDate
              if (paymentDateThisMonth <= endDate) {
                occurrences++;
              }
              
              // Move to next month
              month++;
              if (month > 11) {
                month = 0;
                year++;
              }
            }
            
            total += amount * occurrences;
          } else {
            // Yearly: count how many years have passed before endDate
            let yearsPassed = 0;
            
            for (let y = startYear; y <= endYear; y++) {
              const effectiveDay = getEffectivePaymentDay(y, paymentMonth);
              const paymentDateThisYear = new Date(y, paymentMonth, effectiveDay);
              
              // Check if this year's payment occurred before endDate
              if (paymentDateThisYear <= endDate) {
                yearsPassed++;
              }
            }
            
            total += amount * yearsPassed;
          }
        }
      });
      
      setSubscriptionTotal(Math.round(total * 100) / 100); // Round to 2 decimals
    } catch (e) {
      console.error('Failed to load subscriptions', e);
    }
  }, [range]);

  // Load full subscription details for modal
  const loadSubscriptionDetails = React.useCallback(async () => {
    setSubscriptionsLoading(true);
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data, error: fetchError } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .is('cancelled_at', null) // Only show active subscriptions in modal
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setSubscriptions(data || []);
    } catch (e) {
      console.error('Failed to load subscriptions', e);
    } finally {
      setSubscriptionsLoading(false);
    }
  }, []);

  // Load debt totals for "Owed by me"
  const loadOwedByMeTotal = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data, error: fetchError } = await supabase
        .from('debts')
        .select('amount, person_name')
        .eq('user_id', user.id)
        .eq('type', 'owed_by_me')
        .eq('is_settled', false);

      if (fetchError) throw fetchError;
      
      const total = (data || []).reduce((sum, debt) => sum + Number(debt.amount), 0);
      const uniquePeople = new Set((data || []).map(d => d.person_name)).size;
      
      setOwedByMeTotal(total);
      setOwedByMeCount(uniquePeople);
    } catch (e) {
      console.error('Failed to load owed by me total', e);
    }
  }, []);

  // Load debt totals for "Owed to me"
  const loadOwedToMeTotal = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data, error: fetchError } = await supabase
        .from('debts')
        .select('amount, person_name')
        .eq('user_id', user.id)
        .eq('type', 'owed_to_me')
        .eq('is_settled', false);

      if (fetchError) throw fetchError;
      
      const total = (data || []).reduce((sum, debt) => sum + Number(debt.amount), 0);
      const uniquePeople = new Set((data || []).map(d => d.person_name)).size;
      
      setOwedToMeTotal(total);
      setOwedToMeCount(uniquePeople);
    } catch (e) {
      console.error('Failed to load owed to me total', e);
    }
  }, []);

  // Load debt details for "Owed by me" modal
  const loadOwedByMeDetails = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data, error: fetchError } = await supabase
        .from('debts')
        .select('*')
        .eq('user_id', user.id)
        .eq('type', 'owed_by_me')
        .eq('is_settled', false)
        .order('expected_return_date', { ascending: true });

      if (fetchError) throw fetchError;
      setOwedByMeDebts(data || []);
    } catch (e) {
      console.error('Failed to load owed by me details', e);
    }
  }, []);

  // Load debt details for "Owed to me" modal
  const loadOwedToMeDetails = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data, error: fetchError } = await supabase
        .from('debts')
        .select('*')
        .eq('user_id', user.id)
        .eq('type', 'owed_to_me')
        .eq('is_settled', false)
        .order('expected_return_date', { ascending: true });

      if (fetchError) throw fetchError;
      setOwedToMeDebts(data || []);
    } catch (e) {
      console.error('Failed to load owed to me details', e);
    }
  }, []);

  // Load savings
  const loadSavings = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data, error: fetchError } = await supabase
        .from('savings')
        .select('*')
        .eq('user_id', user.id)
        .order('target_date', { ascending: true });

      if (fetchError) throw fetchError;
      setSavings(data || []);
    } catch (e) {
      console.error('Failed to load savings', e);
    }
  }, []);

  // Load total saved amount from completed savings
  const loadSavedTotal = React.useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data, error: fetchError } = await supabase
        .from('completed_savings')
        .select('saved_amount')
        .eq('user_id', user.id);

      if (fetchError) {
        console.error('Failed to load completed savings:', fetchError);
        return;
      }
      
      const total = (data || []).reduce((sum, item) => sum + Number(item.saved_amount), 0);
      setSavedTotal(Math.round(total * 100) / 100); // Round to 2 decimals
    } catch (e) {
      console.error('Failed to load saved total', e);
    }
  }, []);

  React.useEffect(() => {
    loadSubscriptionsTotal();
    loadOwedByMeTotal();
    loadOwedToMeTotal();
    loadSavings();
    loadSavedTotal();
    
    // Listen for update events
    const handleSubscriptionsUpdate = () => {
      loadSubscriptionsTotal();
      if (subscriptionsModalOpen) {
        loadSubscriptionDetails();
      }
    };
    
    const handleSavingsUpdate = () => {
      loadSavings();
      loadSavedTotal(); // Also reload saved total when savings update
    };
    
    window.addEventListener('subscriptionsUpdated', handleSubscriptionsUpdate);
    window.addEventListener('savingsUpdated', handleSavingsUpdate);
    return () => {
      window.removeEventListener('subscriptionsUpdated', handleSubscriptionsUpdate);
      window.removeEventListener('savingsUpdated', handleSavingsUpdate);
    };
  }, [loadSubscriptionsTotal, loadSubscriptionDetails, subscriptionsModalOpen, loadOwedByMeTotal, loadOwedToMeTotal, loadSavings, loadSavedTotal]);

  // Open subscriptions modal
  const handleOpenSubscriptionsModal = () => {
    setSubscriptionsModalOpen(true);
    loadSubscriptionDetails();
  };

  // Close subscriptions modal
  const handleCloseSubscriptionsModal = () => {
    setSubscriptionsModalOpen(false);
  };

  // Open/close owed by me modal
  const handleOpenOwedByMeModal = () => {
    setOwedByMeModalOpen(true);
    loadOwedByMeDetails();
  };

  const handleCloseOwedByMeModal = () => {
    setOwedByMeModalOpen(false);
  };

  // Open/close owed to me modal
  const handleOpenOwedToMeModal = () => {
    setOwedToMeModalOpen(true);
    loadOwedToMeDetails();
  };

  const handleCloseOwedToMeModal = () => {
    setOwedToMeModalOpen(false);
  };

  // Open/close savings modal
  const handleOpenSavingsModal = () => {
    setSavingsModalOpen(true);
  };

  const handleCloseSavingsModal = () => {
    setSavingsModalOpen(false);
  };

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

  // Handle ESC key for all modals
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (availableModalOpen) {
          handleCloseAvailableModal();
        } else if (expenseModalOpen) {
          handleCloseExpenseModal();
        } else if (incomeModalOpen) {
          handleCloseIncomeModal();
        } else if (savingsModalOpen) {
          handleCloseSavingsModal();
        } else if (owedByMeModalOpen) {
          handleCloseOwedByMeModal();
        } else if (owedToMeModalOpen) {
          handleCloseOwedToMeModal();
        } else if (subscriptionsModalOpen) {
          handleCloseSubscriptionsModal();
        }
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [subscriptionsModalOpen, owedByMeModalOpen, owedToMeModalOpen, savingsModalOpen, incomeModalOpen, expenseModalOpen, availableModalOpen]);

  // incomeTotal and incomeSeries now loaded from DB

  const widgetLinks = [
    { title: "Savings", href: "/dashboard/savings" },
    { title: "Income", href: "/dashboard/income" },
    { title: "Expense", href: "/dashboard/expense" },
    { title: "Subscriptions", href: "/dashboard/subscriptions" },
    { title: "Investments", href: "/dashboard/investments" },
    { title: "Owed by you", href: "/dashboard/owed-by-you" },
    { title: "Owed to you", href: "/dashboard/owed-to-you" },
    { title: "Available", href: "/dashboard/available" },
    { title: "Saved", href: "/dashboard/saved" },
    { title: "Trends", href: "/dashboard/trends" },
  ];

  return (
    <div className="relative grid gap-8">
      {/* Sliding menu from left */}
      <div 
        className={`fixed left-0 top-0 h-full w-64 bg-primary text-primary-foreground border-r shadow-lg transition-transform duration-300 z-40 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6">
          <h2 className="text-lg font-semibold mb-4 text-primary-foreground">Dashboard Widgets</h2>
          <nav className="space-y-2">
            {widgetLinks.map((widget) => (
              <Link
                key={widget.href}
                href={widget.href}
                className="block w-full text-left px-3 py-2 rounded-md hover:bg-primary-foreground/10 transition-colors text-sm text-primary-foreground"
                onClick={() => setMenuOpen(false)}
              >
                {widget.title}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* Toggle button attached to menu */}
      <Button
        size="sm"
        className={`fixed top-1/2 -translate-y-1/2 h-24 w-6 p-0 rounded-r-lg rounded-l-none transition-all duration-300 z-50 ${
          menuOpen ? 'left-64' : 'left-0'
        }`}
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle menu"
      >
        {menuOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </Button>
      <div className="flex gap-8 items-start">
        {/* Spacer matching left Savings widget */}
        <div className="w-[210px] sm:w-[240px] flex-shrink-0"></div>
        
        {/* Toggle buttons aligned with center column */}
        <div className="flex-1 min-w-0 max-w-3xl flex items-center gap-8">
          <Button
            size="sm"
            className="flex-1 h-8 px-2 text-xs"
            variant={range === "month" ? undefined : "outline"}
            onClick={() => setRange("month")}
          >
            Current Month
          </Button>
          <Button
            size="sm"
            className="flex-1 h-8 px-2 text-xs"
            variant={range === "year" ? undefined : "outline"}
            onClick={() => setRange("year")}
          >
            Current Year
          </Button>
          <Button
            size="sm"
            className="flex-1 h-8 px-2 text-xs"
            variant={range === "all" ? undefined : "outline"}
            onClick={() => setRange("all")}
          >
            All Time
          </Button>
        </div>
        
        {/* Spacer matching right Trends widget */}
        <div className="w-[210px] sm:w-[240px] flex-shrink-0"></div>
      </div>

      {error && <div className="text-sm text-destructive border rounded-md p-3">{error}</div>}

      {/* Layout matching inspiration: tall Savings (left), center grid, tall Trends (right) */}
      <div className="flex gap-8 items-start">
        {/* Left rail: Savings (tall, clickable) */}
        <button
          onClick={handleOpenSavingsModal}
          className="rounded-lg border p-6 h-full w-[210px] sm:w-[240px] flex-shrink-0 transition-colors hover:bg-accent hover:text-accent-foreground flex flex-col"
        >
          <div className="text-center">
            <div className="text-sm text-muted-foreground mb-4">Savings</div>
          </div>
          {savings.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-sm text-muted-foreground">No savings yet</p>
            </div>
          ) : (
            <div className="space-y-4 flex-1">
              {savings.slice(0, 3).map((saving) => {
                const percentage = Math.min(100, Math.round((saving.current_amount / saving.target_amount) * 100));
                return (
                  <div key={saving.id} className="space-y-2 text-left">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium truncate flex-1">{saving.goal_name}</p>
                      <span className="text-xs font-semibold whitespace-nowrap">{percentage}%</span>
                    </div>
                    <div className="bg-muted rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-secondary h-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      ₹{saving.current_amount.toLocaleString()} / ₹{saving.target_amount.toLocaleString()}
                    </p>
                  </div>
                );
              })}
              {savings.length > 3 && (
                <p className="text-xs text-muted-foreground text-center pt-2">
                  +{savings.length - 3} more
                </p>
              )}
            </div>
          )}
        </button>

        {/* Center column: 3 rows of widgets */}
        <div className="flex-1 min-w-0 max-w-3xl">
          <div className="grid gap-8">
            {/* Row 1: Income, Expense, Subscriptions */}
            <div className="grid gap-8" style={{gridTemplateColumns: 'repeat(3, minmax(0, 1fr)'}}>
              <button
                onClick={handleOpenIncomeModal}
                className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between transition-colors hover:bg-accent hover:text-accent-foreground text-left w-full"
              >
                <div className="text-sm text-muted-foreground mb-2">Income</div>
                <div className="text-2xl font-semibold">₹{incomeTotal.toLocaleString()}</div>
              </button>
              <button
                onClick={handleOpenExpenseModal}
                className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between transition-colors hover:bg-accent hover:text-accent-foreground text-left w-full"
              >
                <div className="text-sm text-muted-foreground mb-2">Expense</div>
                <div className="text-2xl font-semibold">₹{expenseTotal.toLocaleString()}</div>
              </button>
              <button
                onClick={handleOpenSubscriptionsModal}
                className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between transition-colors hover:bg-accent hover:text-accent-foreground text-left w-full"
              >
                <div className="text-sm text-muted-foreground mb-2">Subscriptions</div>
                <div className="text-2xl font-semibold">₹{subscriptionTotal.toLocaleString()}</div>
              </button>
            </div>

          {/* Row 2: Investments, Owed by you, Owed to you */}
          <div className="grid gap-8" style={{gridTemplateColumns: 'repeat(3, minmax(0, 1fr))'}}>
            <div className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between">
              <div className="text-sm text-muted-foreground mb-2">Investments</div>
              <div className="text-2xl font-semibold">—</div>
            </div>
            <button
              onClick={handleOpenOwedByMeModal}
              className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between transition-colors hover:bg-accent hover:text-accent-foreground text-left w-full"
            >
              <div className="text-sm text-muted-foreground mb-2">Owed by you</div>
              <div className="text-base font-medium">
                {owedByMeCount > 0 
                  ? `You owe a total of ₹${owedByMeTotal.toLocaleString()} to ${owedByMeCount} ${owedByMeCount === 1 ? 'person' : 'people'}`
                  : 'No pending debts'}
              </div>
            </button>
            <button
              onClick={handleOpenOwedToMeModal}
              className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between transition-colors hover:bg-accent hover:text-accent-foreground text-left w-full"
            >
              <div className="text-sm text-muted-foreground mb-2">Owed to you</div>
              <div className="text-base font-medium">
                {owedToMeCount > 0 
                  ? `${owedToMeCount} ${owedToMeCount === 1 ? 'person owes' : 'people owe'} you a total of ₹${owedToMeTotal.toLocaleString()}`
                  : 'No pending receivables'}
              </div>
            </button>
          </div>

          {/* Row 3: Available (wide), Saved */}
          <div className="grid gap-8" style={{gridTemplateColumns: '2fr 1fr'}}>
            <button
              onClick={handleOpenAvailableModal}
              className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between transition-colors hover:bg-accent hover:text-accent-foreground text-left w-full"
            >
              <div className="text-sm text-muted-foreground mb-2">Available</div>
              <div className="text-2xl font-semibold">₹{(incomeTotal - expenseTotal).toLocaleString()}</div>
            </button>
            <div className="rounded-lg border p-6 min-h-[140px] flex flex-col justify-between">
              <div className="text-sm text-muted-foreground mb-2">Saved</div>
              <div className="text-2xl font-semibold">₹{savedTotal.toLocaleString()}</div>
            </div>
          </div>
          </div>
        </div>

        {/* Right rail: Trends (tall, clickable) */}
        <Link href="/dashboard/trends" className="rounded-lg border p-6 h-full w-[210px] sm:w-[240px] flex-shrink-0 flex flex-col items-center justify-center transition-colors hover:bg-accent hover:text-accent-foreground">
          <div className="text-center">
            <div className="text-sm text-muted-foreground mb-2">Trends</div>
            <div className="text-3xl font-semibold">View</div>
          </div>
        </Link>
      </div>

      {/* Subscriptions Modal */}
      {subscriptionsModalOpen && (
        <>
          {/* Backdrop with blur */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseSubscriptionsModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          {/* Modal Content */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4 max-h-[80vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold">Active Subscriptions</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={handleCloseSubscriptionsModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Loading State */}
              {subscriptionsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <p className="text-muted-foreground">Loading subscriptions...</p>
                </div>
              ) : subscriptions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <p className="text-muted-foreground text-lg mb-4">
                    No active subscriptions found
                  </p>
                  <Link href="/dashboard/subscriptions">
                    <Button>Add Your First Subscription</Button>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Subscriptions Table */}
                  <div className="rounded-lg border overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-secondary/30">
                          <tr>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Subscription Name</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Category</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Type</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Payment Date</th>
                            <th className="px-6 py-4 text-right text-sm font-semibold">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subscriptions.map((subscription) => (
                            <tr key={subscription.id} className="border-t hover:bg-muted/30 transition-colors">
                              <td className="px-6 py-4 font-medium">{subscription.name}</td>
                              <td className="px-6 py-4">{subscription.category}</td>
                              <td className="px-6 py-4">{subscription.subscription_type}</td>
                              <td className="px-6 py-4">{formatPaymentDate(subscription)}</td>
                              <td className="px-6 py-4 text-right font-semibold">₹{subscription.amount.toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Footer with total and link */}
                  <div className="flex items-center justify-between mt-6 pt-4 border-t">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Monthly Subscriptions</p>
                      <p className="text-2xl font-semibold">₹{subscriptionTotal.toLocaleString()}</p>
                    </div>
                    <Link href="/dashboard/subscriptions">
                      <Button variant="outline">
                        Manage Subscriptions
                      </Button>
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Owed By Me Modal */}
      {owedByMeModalOpen && (
        <>
          {/* Backdrop with blur */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseOwedByMeModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          {/* Modal Content */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4 max-h-[80vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold">Owed By You</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={handleCloseOwedByMeModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Debts List */}
              {owedByMeDebts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <p className="text-muted-foreground text-lg mb-4">
                    No pending debts
                  </p>
                  <Link href="/dashboard/owed-by-you">
                    <Button>Add Your First Debt</Button>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Debts Table */}
                  <div className="rounded-lg border overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-secondary/30">
                          <tr>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Person Name</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Amount</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Description</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Expected Return</th>
                          </tr>
                        </thead>
                        <tbody>
                          {owedByMeDebts.map((debt) => {
                            const date = new Date(debt.expected_return_date);
                            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                            const formattedDate = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
                            
                            return (
                              <tr key={debt.id} className="border-t hover:bg-muted/30 transition-colors">
                                <td className="px-6 py-4 font-medium">{debt.person_name}</td>
                                <td className="px-6 py-4 font-semibold">₹{debt.amount.toLocaleString()}</td>
                                <td className="px-6 py-4">{debt.description || '—'}</td>
                                <td className="px-6 py-4">{formattedDate}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Footer with total and link */}
                  <div className="flex items-center justify-between mt-6 pt-4 border-t">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Amount Owed</p>
                      <p className="text-2xl font-semibold">₹{owedByMeTotal.toLocaleString()}</p>
                    </div>
                    <Link href="/dashboard/owed-by-you">
                      <Button variant="outline">
                        Manage Debts
                      </Button>
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Owed To Me Modal */}
      {owedToMeModalOpen && (
        <>
          {/* Backdrop with blur */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseOwedToMeModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          {/* Modal Content */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4 max-h-[80vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold">Owed To You</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={handleCloseOwedToMeModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Debts List */}
              {owedToMeDebts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <p className="text-muted-foreground text-lg mb-4">
                    No pending receivables
                  </p>
                  <Link href="/dashboard/owed-to-you">
                    <Button>Add Your First Receivable</Button>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Debts Table */}
                  <div className="rounded-lg border overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-secondary/30">
                          <tr>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Person Name</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Amount</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Description</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Expected Return</th>
                          </tr>
                        </thead>
                        <tbody>
                          {owedToMeDebts.map((debt) => {
                            const date = new Date(debt.expected_return_date);
                            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                            const formattedDate = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
                            
                            return (
                              <tr key={debt.id} className="border-t hover:bg-muted/30 transition-colors">
                                <td className="px-6 py-4 font-medium">{debt.person_name}</td>
                                <td className="px-6 py-4 font-semibold">₹{debt.amount.toLocaleString()}</td>
                                <td className="px-6 py-4">{debt.description || '—'}</td>
                                <td className="px-6 py-4">{formattedDate}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Footer with total and link */}
                  <div className="flex items-center justify-between mt-6 pt-4 border-t">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Amount Owed To You</p>
                      <p className="text-2xl font-semibold">₹{owedToMeTotal.toLocaleString()}</p>
                    </div>
                    <Link href="/dashboard/owed-to-you">
                      <Button variant="outline">
                        Manage Receivables
                      </Button>
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Savings Modal */}
      {savingsModalOpen && (
        <>
          {/* Backdrop with blur */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseSavingsModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          {/* Modal Content */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4 max-h-[80vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold">All Savings Goals</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={handleCloseSavingsModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Savings List */}
              {savings.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <p className="text-muted-foreground text-lg mb-4">
                    No savings goals yet
                  </p>
                  <Link href="/dashboard/savings">
                    <Button>Start Your First Saving</Button>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Savings Table */}
                  <div className="rounded-lg border overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-secondary/30">
                          <tr>
                            <th className="px-4 py-3 text-left text-sm font-semibold w-[25%]">Saving For</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold w-[18%]">Target Amount</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold w-[18%]">Saved Amount</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold w-[24%]">Progress</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold w-[15%]">Target Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {savings.map((saving) => {
                            const date = new Date(saving.target_date);
                            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                            const formattedDate = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
                            const percentage = Math.min(100, Math.round((saving.current_amount / saving.target_amount) * 100));
                            
                            return (
                              <tr key={saving.id} className="border-t hover:bg-muted/30 transition-colors">
                                <td className="px-4 py-3 font-medium">{saving.goal_name}</td>
                                <td className="px-4 py-3 font-semibold">₹{saving.target_amount.toLocaleString()}</td>
                                <td className="px-4 py-3">₹{saving.current_amount.toLocaleString()}</td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden min-w-[80px]">
                                      <div 
                                        className="bg-secondary h-full transition-all"
                                        style={{ width: `${percentage}%` }}
                                      />
                                    </div>
                                    <span className="text-sm font-medium whitespace-nowrap">{percentage}%</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3">{formattedDate}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Footer with link */}
                  <div className="flex items-center justify-end mt-6 pt-4 border-t">
                    <Link href="/dashboard/savings">
                      <Button variant="outline">
                        Manage Savings
                      </Button>
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Income Modal */}
      {incomeModalOpen && (
        <>
          {/* Backdrop with blur */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseIncomeModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          {/* Modal Content */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4 max-h-[80vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold">Current Month Income</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={handleCloseIncomeModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Income List */}
              {incomeDetails.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <p className="text-muted-foreground text-lg mb-4">
                    No income recorded this month
                  </p>
                  <Link href="/dashboard/income">
                    <Button>Add Income</Button>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Income Table */}
                  <div className="rounded-lg border overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-secondary/30">
                          <tr>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Date</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Source</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Category</th>
                            <th className="px-6 py-4 text-right text-sm font-semibold">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {incomeDetails.map((income) => {
                            const date = new Date(income.occurred_on);
                            const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                            
                            return (
                              <tr key={income.id} className="border-t hover:bg-muted/30 transition-colors">
                                <td className="px-6 py-4">{formattedDate}</td>
                                <td className="px-6 py-4 font-medium">{income.source || 'Unknown'}</td>
                                <td className="px-6 py-4">{income.category_id || '—'}</td>
                                <td className="px-6 py-4 text-right font-semibold">₹{Number(income.amount).toLocaleString()}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Footer with total and link */}
                  <div className="flex items-center justify-between mt-6 pt-4 border-t">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Income This Month</p>
                      <p className="text-2xl font-semibold">₹{incomeTotal.toLocaleString()}</p>
                    </div>
                    <Link href="/dashboard/income">
                      <Button variant="outline">
                        Manage Income
                      </Button>
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Expense Modal */}
      {expenseModalOpen && (
        <>
          {/* Backdrop with blur */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseExpenseModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          {/* Modal Content */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4 max-h-[80vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold">Current Month Expenses</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={handleCloseExpenseModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Expense List */}
              {expenseDetails.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <p className="text-muted-foreground text-lg mb-4">
                    No expenses recorded this month
                  </p>
                  <Link href="/dashboard/expense">
                    <Button>Add Expense</Button>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Expense Table */}
                  <div className="rounded-lg border overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-secondary/30">
                          <tr>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Date</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Category</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">Description</th>
                            <th className="px-6 py-4 text-right text-sm font-semibold">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {expenseDetails.map((expense) => {
                            const date = new Date(expense.occurred_on);
                            const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                            
                            return (
                              <tr key={expense.id} className="border-t hover:bg-muted/30 transition-colors">
                                <td className="px-6 py-4">{formattedDate}</td>
                                <td className="px-6 py-4 font-medium">{expense.category_id || 'Uncategorized'}</td>
                                <td className="px-6 py-4">{expense.description || '—'}</td>
                                <td className="px-6 py-4 text-right font-semibold">₹{Number(expense.amount).toLocaleString()}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Footer with total and link */}
                  <div className="flex items-center justify-between mt-6 pt-4 border-t">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Expenses This Month</p>
                      <p className="text-2xl font-semibold">₹{expenseTotal.toLocaleString()}</p>
                    </div>
                    <Link href="/dashboard/expense">
                      <Button variant="outline">
                        Manage Expenses
                      </Button>
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Available Modal */}
      {availableModalOpen && (
        <>
          {/* Backdrop with blur */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[60]"
            onClick={handleCloseAvailableModal}
            style={{ backdropFilter: 'blur(12px)' }}
          />

          {/* Modal Content */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl z-[70]">
            <div className="bg-background border rounded-lg shadow-lg p-6 mx-4 max-h-[80vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold">Available Balance Breakdown</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={handleCloseAvailableModal}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Available Balance Summary */}
              <div className="rounded-lg border p-6 bg-gradient-to-br from-secondary/5 to-secondary/10 mb-6">
                <div className="text-center">
                  <div className="text-sm text-muted-foreground mb-2">Total Available</div>
                  <div className="text-5xl font-bold text-secondary mb-4">₹{(incomeTotal - expenseTotal).toLocaleString()}</div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Income</div>
                      <div className="font-semibold text-lg">₹{incomeTotal.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Expenses</div>
                      <div className="font-semibold text-lg">₹{expenseTotal.toLocaleString()}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Allocation Breakdown */}
              {allocationDetails && (allocationDetails.savings_amount > 0 || allocationDetails.investments_amount > 0 || allocationDetails.debts_amount > 0 || allocationDetails.expenses_amount > 0) ? (
                <>
                  <h3 className="font-semibold mb-4">Budget Allocation</h3>
                  <div className="space-y-3">
                    {allocationDetails.savings_amount > 0 && (
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="font-medium">Savings</div>
                        <div className="font-semibold">₹{allocationDetails.savings_amount.toLocaleString()}</div>
                      </div>
                    )}
                    {allocationDetails.investments_amount > 0 && (
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="font-medium">Investments</div>
                        <div className="font-semibold">₹{allocationDetails.investments_amount.toLocaleString()}</div>
                      </div>
                    )}
                    {allocationDetails.debts_amount > 0 && (
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="font-medium">Debts</div>
                        <div className="font-semibold">₹{allocationDetails.debts_amount.toLocaleString()}</div>
                      </div>
                    )}
                    {allocationDetails.expenses_amount > 0 && (
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="font-medium">Monthly Expenses Budget</div>
                        <div className="font-semibold">₹{allocationDetails.expenses_amount.toLocaleString()}</div>
                      </div>
                    )}
                    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="font-medium">Unallocated</div>
                      <div className="font-semibold">
                        ₹{((incomeTotal - expenseTotal) - (allocationDetails.savings_amount + allocationDetails.investments_amount + allocationDetails.debts_amount + allocationDetails.expenses_amount)).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">
                    No budget allocation set yet
                  </p>
                  <Link href="/dashboard/available">
                    <Button>Set Budget Allocation</Button>
                  </Link>
                </div>
              )}

              {/* Footer */}
              <div className="flex justify-end mt-6 pt-4 border-t">
                <Link href="/dashboard/available">
                  <Button variant="outline">
                    Manage Allocation
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function monthShortFromMM(mm: string) {
  const idx = Math.max(0, Math.min(11, parseInt(mm, 10) - 1));
  return ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][idx];
}

function formatXLabels(range: Range, raw: string[]): string[] {
  if (range === "year") {
    // raw contains MM
    return raw.map((mm) => monthShortFromMM(mm));
  }
  if (range === "all") {
    // raw contains YYYY-MM; convert to Mon YY
    return raw.map((ym) => {
      const [yyyy, mm] = ym.split("-");
      const mon = monthShortFromMM(mm);
      const yy = yyyy.slice(2);
      return `${mon} ${yy}`;
    });
  }
  return raw; // month range already day-of-month
}
