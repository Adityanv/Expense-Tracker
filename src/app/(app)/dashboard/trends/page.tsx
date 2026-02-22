"use client";

import * as React from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import Link from "next/link";

type Range = "month" | "year" | "all";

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
  const map = new Map<string, number>();
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

  for (const r of rows) {
    const date = new Date(String(r.occurred_on));
    const key = range === "month" ? ymd(date) : ym(date);
    map.set(key, (map.get(key) ?? 0) + Number(r.amount || 0));
  }

  if (range === "month") {
    const keys = Array.from(map.keys()).sort();
    return keys.map((k) => ({ label: k.slice(8, 10), y: map.get(k) ?? 0 }));
  }
  if (range === "year") {
    const keys = Array.from(map.keys())
      .filter((k) => k.startsWith(String(new Date().getFullYear())))
      .sort();
    return keys.map((k) => ({ label: k.slice(5, 7), y: map.get(k) ?? 0 }));
  }
  const keys = Array.from(map.keys()).sort();
  return keys.map((k) => ({ label: k, y: map.get(k) ?? 0 }));
}

function monthShortFromMM(mm: string) {
  const idx = Math.max(0, Math.min(11, parseInt(mm, 10) - 1));
  return ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][idx];
}

function formatXLabels(range: Range, raw: string[]): string[] {
  if (range === "year") {
    return raw.map((mm) => monthShortFromMM(mm));
  }
  if (range === "all") {
    return raw.map((ym) => {
      const [yyyy, mm] = ym.split("-");
      const mon = monthShortFromMM(mm);
      const yy = yyyy.slice(2);
      return `${mon} ${yy}`;
    });
  }
  return raw;
}

function formatTableRows(range: Range, points: LabeledPoint[]): { label: string; amount: number }[] {
  if (range === "month") {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    return points.map((p) => ({ label: `${yyyy}-${mm}-${String(p.label).padStart(2, "0")}` , amount: p.y }));
  }
  if (range === "year") {
    const yyyy = String(new Date().getFullYear());
    return points.map((p) => ({ label: `${monthShortFromMM(String(p.label))} ${yyyy}`, amount: p.y }));
  }
  // all time: p.label is YYYY-MM
  return points.map((p) => {
    const [yyyy, mm] = String(p.label).split("-");
    return { label: `${monthShortFromMM(mm)} ${yyyy}`, amount: p.y };
  });
}

function MiniLineChart({ points, xLabels }: { points: LabeledPoint[]; xLabels: string[] }) {
  const width = 900;
  const height = 360;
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

  const x0 = n > 0 ? scaleX(0) : padL;
  const xLast = n > 0 ? scaleX(n - 1) : width - padR;
  const areaD = n > 0 ? `M${x0},${height - padB} ` + points.map((p, idx) => `L${scaleX(idx)},${scaleY(p.y)}`).join(" ") + ` L${xLast},${height - padB} Z` : "";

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

      {areaD && <path d={areaD} fill={`url(#${gradId})`} />}

      <line x1={padL} y1={height - padB} x2={width - padR} y2={height - padB} stroke="#000" strokeWidth={1.75} />
      <line x1={padL} y1={padT} x2={padL} y2={height - padB} stroke="#000" strokeWidth={1.75} />

      {yTicks.map((t, i) => (
        <g key={`y-${i}`}>
          <line x1={padL} x2={width - padR} y1={scaleY(t)} y2={scaleY(t)} stroke={sec} strokeWidth={1} style={{ opacity: 0.6 }} />
          <text x={padL - 8} y={scaleY(t)} textAnchor="end" dominantBaseline="middle" fill={sec} className="text-[12px] font-medium">
            ₹{t.toLocaleString()}
          </text>
        </g>
      ))}

      {xLabels.map((lab, i) => (
        <text key={`x-${i}`} x={scaleX(i)} y={height - padB + 16} textAnchor="middle" fill={sec} className="text-[12px] font-medium">
          {lab}
        </text>
      ))}

      <path d={d} fill="none" className="stroke-[3]" stroke={sec} strokeLinecap="round" opacity={0.95} />
    </svg>
  );
}

export default function TrendsPage() {
  const [range, setRange] = React.useState<Range>("month");
  const [mode, setMode] = React.useState<"expense" | "income">("expense");
  const [expenseSeries, setExpenseSeries] = React.useState<LabeledPoint[]>([]);
  const [incomeSeries, setIncomeSeries] = React.useState<LabeledPoint[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);
  const [showDetails, setShowDetails] = React.useState<boolean>(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [e, i] = await Promise.all([
        fetchExpensesTotal(range),
        fetchIncomesTotal(range),
      ]);
      setExpenseSeries(buildSeries(e.rows, range));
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

  return (
    <div className="grid gap-4">
      <div className="relative py-6 mx-6 sm:mx-8">
        <div className="absolute left-0 top-1/2 -translate-y-1/2">
          <Link href="/dashboard">
            <Button size="sm">← Dashboard</Button>
          </Link>
        </div>
        <div className="text-3xl font-semibold text-center">Financial Trends</div>
      </div>

      {error && <div className="text-sm text-destructive border rounded-md p-3">{error}</div>}

      {/* Centered range toggle (full-width grid ensures perfect centering) */}
      <div className="w-full grid place-items-center">
        <div className="flex items-center gap-2">
          <Button size="sm" variant={range === "month" ? undefined : "outline"} onClick={() => setRange("month")}>Current Month</Button>
          <Button size="sm" variant={range === "year" ? undefined : "outline"} onClick={() => setRange("year")}>Current Year</Button>
          <Button size="sm" variant={range === "all" ? undefined : "outline"} onClick={() => setRange("all")}>All Time</Button>
        </div>
      </div>

      <div className="rounded-md border p-6 mx-6 sm:mx-8">

        <div className="grid grid-cols-[1fr,auto] items-center min-h-[360px] gap-4">
          {/* Chart area */}
          <div className="px-3">
            {loading ? (
              <div className="h-[360px] animate-pulse rounded-md bg-muted" />
            ) : (
              <MiniLineChart
                points={mode === "expense" ? expenseSeries : incomeSeries}
                xLabels={formatXLabels(range, (mode === "expense" ? expenseSeries : incomeSeries).map((p) => p.label))}
              />
            )}
          </div>
          {/* Expense/Income row inside card on the right */}
          <div className="flex items-center justify-center gap-4">
            <Button size="sm" className="justify-center text-center" variant={mode === "expense" ? undefined : "outline"} onClick={() => setMode("expense")}>Expense</Button>
            <Button size="sm" className="justify-center text-center" variant={mode === "income" ? undefined : "outline"} onClick={() => setMode("income")}>Income</Button>
          </div>
        </div>

      </div>

      {/* Details toggle outside the chart card */}
      <div className="pt-4 flex justify-center">
        <Button size="sm" onClick={() => setShowDetails((s) => !s)}>
          {showDetails ? "Hide Details" : "View Details"}
        </Button>
      </div>

      {/* Details table with its own border */}
      {showDetails && (
        <div className="rounded-md border p-6 mx-6 sm:mx-8 overflow-x-auto">
          <table className="w-full text-lg">
            <thead>
              <tr className="text-muted-foreground">
                <th className="py-3 px-3 text-center">{range === "month" ? "Date" : "Month"}</th>
                <th className="py-3 px-3 text-center">{mode === "expense" ? "Expense" : "Income"}</th>
              </tr>
            </thead>
            <tbody>
              {formatTableRows(range, (mode === "expense" ? expenseSeries : incomeSeries)).map((row, idx) => (
                <tr key={idx} className={idx % 2 ? "bg-muted/30" : undefined}>
                  <td className="py-3 px-3 text-center">{row.label}</td>
                  <td className="py-3 px-3 text-center">₹{row.amount.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
