"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ResetConfirmPage() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [password, setPassword] = React.useState("");
  const [updating, setUpdating] = React.useState(false);
  const [success, setSuccess] = React.useState(false);

  React.useEffect(() => {
    const init = async () => {
      try {
        const supabase = createSupabaseBrowser();
        // Supabase JS will parse the hash and establish a session automatically on this page load
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) {
          setError(error.message);
        }
      } catch (e: any) {
        setError(e?.message ?? "Unexpected error");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowser();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setError(error.message);
        setUpdating(false);
        return;
      }
      // Sign out to require re-auth with the new password
      await supabase.auth.signOut();
      setSuccess(true);
    } catch (e: any) {
      setError(e?.message ?? "Unexpected error");
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-dvh grid place-items-center p-4">
        <div className="text-sm text-muted-foreground">Preparing password reset…</div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh grid place-items-center p-4">
      {success ? (
        <div className="w-full max-w-sm grid gap-3 rounded-lg border p-4 text-center">
          <h1 className="text-xl font-semibold">Your password has been changed</h1>
          <p className="text-sm text-muted-foreground">Please sign in again with your new password.</p>
          <Button onClick={() => router.replace("/login")}>Go to sign in</Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="w-full max-w-sm grid gap-4 rounded-lg border p-4">
          <div>
            <h1 className="text-xl font-semibold">Set a new password</h1>
            <p className="text-sm text-muted-foreground">Enter your new password below.</p>
          </div>
          {error && (
            <div className="text-sm text-destructive border rounded-md p-3">{error}</div>
          )}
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
          <Button type="submit" disabled={updating}>
            {updating ? "Updating…" : "Update password"}
          </Button>
        </form>
      )}
    </div>
  );
}
