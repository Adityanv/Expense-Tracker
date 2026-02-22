"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function InvestmentsPage() {
  return (
    <div className="grid gap-6 p-6">
      {/* Header with back button */}
      <div className="relative py-6">
        <div className="absolute left-0 top-1/2 -translate-y-1/2">
          <Link href="/dashboard">
            <Button size="sm">← Dashboard</Button>
          </Link>
        </div>
        <h1 className="text-3xl font-semibold text-center">Investments</h1>
      </div>

      {/* Content Card */}
      <div className="rounded-lg border p-8">
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
          <div className="text-6xl font-bold text-primary">—</div>
          <p className="text-muted-foreground text-center max-w-md">
            Monitor your investment portfolio. Track performance, diversification, and returns.
          </p>
        </div>
      </div>

      {/* Placeholder for future features */}
      <div className="rounded-lg border p-6">
        <h2 className="text-xl font-semibold mb-4">Investment Portfolio</h2>
        <p className="text-muted-foreground">
          Future features: Portfolio overview, asset allocation, performance metrics, and investment recommendations.
        </p>
      </div>
    </div>
  );
}
