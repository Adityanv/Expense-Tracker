"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/theme-toggle";
import { createSupabaseBrowser } from "@/lib/supabase/client";

const SignUpSchema = z.object({
  email: z.string().email({ message: "Enter a valid email." }),
  password: z.string().min(6, { message: "At least 6 characters." }),
  full_name: z.string().max(120).optional().nullable(),
});

type SignUpValues = z.infer<typeof SignUpSchema>;

export default function SignUpPage() {
  const [submitting, setSubmitting] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const router = useRouter();

  const form = useForm<SignUpValues>({
    resolver: zodResolver(SignUpSchema),
    defaultValues: { email: "", password: "", full_name: "" },
    mode: "onTouched",
  });

  // Supabase configured; no env checks needed

  const onSubmit = async (values: SignUpValues) => {
    setSubmitting(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const supabase = createSupabaseBrowser();
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
      const emailRedirectTo = `${siteUrl}/auth/callback`;
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: { emailRedirectTo, data: { full_name: values.full_name || undefined } },
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }

      // If we already have a session, upsert profile and go to dashboard
      if (data.session && data.user?.id) {
        await supabase.from("profiles").upsert({ id: data.user.id, full_name: values.full_name ?? null });
        router.push("/dashboard");
        return;
      }

      // Try immediate sign-in when confirmations are enabled but permitted
      const { data: siData, error: siError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (!siError && siData.user?.id) {
        await supabase.from("profiles").upsert({ id: siData.user.id, full_name: values.full_name ?? null });
        router.push("/dashboard");
        return;
      }

      // Otherwise, ask user to confirm email
      setMessage("Please check your email to confirm your account.");
      form.reset({ email: values.email, password: "", full_name: values.full_name ?? "" });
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
            <CardTitle>Create your account</CardTitle>
            <CardDescription>Sign up to start tracking your expenses</CardDescription>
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

              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" placeholder="••••••••" {...form.register("password")} />
                {form.formState.errors.password && (
                  <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="full_name">Full name (optional)</Label>
                <Input id="full_name" type="text" placeholder="Jane Doe" {...form.register("full_name")} />
                {form.formState.errors.full_name && (
                  <p className="text-xs text-destructive">{form.formState.errors.full_name.message}</p>
                )}
              </div>

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? "Creating…" : "Create account"}
              </Button>

              <div className="text-sm text-muted-foreground text-center">
                Already have an account? <Link href="/login" className="underline underline-offset-4">Sign in</Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
