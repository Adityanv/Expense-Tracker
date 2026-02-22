"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function SavedPage() {
  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Header - Fixed */}
      <div className="relative py-6 px-6 shrink-0">
        <div className="absolute left-0 top-1/2 -translate-y-1/2">
          <Link href="/dashboard">
            <Button size="sm">← Dashboard</Button>
          </Link>
        </div>
        <h1 className="text-3xl font-semibold text-center">Saved</h1>
      </div>

      {/* Main Content - Scrollable */}
      <div className="flex-1 overflow-y-auto px-6">
        <div className="space-y-6 pb-6">
          {/* Content Card */}
          <div className="rounded-lg border p-8">
            <div className="flex flex-col items-center justify-center min-h-[300px] space-y-4">
              <div className="text-6xl font-bold text-primary">—</div>
              <p className="text-muted-foreground text-center max-w-md">
                Total amount saved over time. Track your progress towards financial goals.
              </p>
            </div>
          </div>

          {/* Placeholder for future features */}
          <div className="rounded-lg border p-6">
            <h2 className="text-xl font-semibold mb-4">Savings Tracker</h2>
            <p className="text-muted-foreground">
              Future features: Savings timeline, goal tracking, achievement badges, and savings rate analysis.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
