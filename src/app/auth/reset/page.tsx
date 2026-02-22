"use client";

import * as React from "react";
import Link from "next/link";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/theme-toggle";
import { createSupabaseBrowser } from "@/lib/supabase/client";

const ResetSchema = z.object({
  email: z.string().email({ message: "Enter a valid email." }),
});

type ResetValues = z.infer<typeof ResetSchema>;

export default function ResetPage() {
  const [submitting, setSubmitting] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const form = useForm<ResetValues>({
    resolver: zodResolver(ResetSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  // Supabase configured; no env checks needed

  const onSubmit = async (values: ResetValues) => {
    setSubmitting(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const supabase = createSupabaseBrowser();
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
      const redirectTo = `${siteUrl}/auth/reset/confirm`;
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, { redirectTo });
      if (error) {
        setErrorMsg(error.message);
      } else {
        setMessage("Check your email for a password reset link.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh grid grid-rows-[auto,1fr] bg-background">
      <header className="container max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="size-6 rounded-md bg-primary" />
          <span className="font-medium">Expense Dashboard</span>
        </div>
        <ThemeToggle />
      </header>

      <main className="container mx-auto px-4 grid place-items-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Forgot your password?</CardTitle>
            <CardDescription>Enter your email and we’ll send you a reset link</CardDescription>
          </CardHeader>
          <CardContent>
            {errorMsg && (
              <div className="mb-4 text-sm rounded-md border p-3 text-destructive">{errorMsg}</div>
            )}
            {message && (
              <div className="mb-4 text-sm rounded-md border p-3">{message}</div>
            )}

            <form className="grid gap-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="you@example.com" {...form.register("email")} />
                {form.formState.errors.email && (
                  <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
                )}
              </div>

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? "Sending…" : "Send reset link"}
              </Button>

              <div className="text-sm text-muted-foreground text-center">
                <Link href="/login" className="underline underline-offset-4">Back to sign in</Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
