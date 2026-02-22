"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AuthCallbackPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isRecovery, setIsRecovery] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [upsertingProfile, setUpsertingProfile] = React.useState(false);

  React.useEffect(() => {
    const handle = async () => {
      const supabase = createSupabaseBrowser();
      try {
        // Supabase sends params in the URL hash (#type=recovery&...), not search.
        // Read from hash first, then fall back to search params.
        const hash = typeof window !== "undefined" ? window.location.hash : "";
        const hashParams = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
        const type = hashParams.get("type") || params.get("type") || "";
        const flow = hashParams.get("flow") || params.get("flow") || "";
        const isRecoveryFlow = type === "recovery" || flow === "recovery";
        setIsRecovery(isRecoveryFlow);

        // Exchange the URL for a session is handled by the Supabase JS client automatically
        // in the browser when redirected. Just check if we have a user.
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) {
          setError(error.message);
          setLoading(false);
          return;
        }

        // If we have a user, ensure a profile row exists
        if (user?.id) {
          setUpsertingProfile(true);
          await supabase.from("profiles").upsert({ id: user.id });
          setUpsertingProfile(false);
        }

        if (!isRecoveryFlow && (!type || type === "signup")) {
          // After email confirmation
          setLoading(false);
          // Brief pause then route to login or dashboard if already signed in
          if (user) router.replace("/dashboard");
          else router.replace("/login");
          return;
        }

        if (!isRecoveryFlow && type === "magiclink") {
          setLoading(false);
          router.replace(user ? "/dashboard" : "/login");
          return;
        }

        // If it's a password recovery, render reset form below
        setLoading(false);
      } catch (e: any) {
        setError(e?.message ?? "Unexpected error");
        setLoading(false);
      }
    };
    handle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const supabase = createSupabaseBrowser();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setError(error.message);
      return;
    }
    router.replace("/dashboard");
  };

  if (loading) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <div className="text-sm text-muted-foreground">Completing authentication…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <div className="rounded-md border p-4 text-destructive text-sm max-w-md">{error}</div>
      </div>
    );
  }

  if (isRecovery) {
    return (
      <div className="min-h-dvh grid place-items-center p-4">
        <form onSubmit={onUpdatePassword} className="w-full max-w-sm grid gap-4 rounded-lg border p-4">
          <div>
            <h1 className="text-xl font-semibold">Set a new password</h1>
            <p className="text-sm text-muted-foreground">Enter a new password for your account.</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">New password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit">Update password</Button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-dvh grid place-items-center p-4">
      <div className="grid gap-2 text-center">
        {upsertingProfile ? (
          <p className="text-sm text-muted-foreground">Setting up your account…</p>
        ) : (
          <>
            <h1 className="text-xl font-semibold">Email confirmed</h1>
            <p className="text-sm text-muted-foreground">Redirecting…</p>
          </>
        )}
      </div>
    </div>
  );
}
