"use client";

import * as React from "react";
import Link from "next/link";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
 import { useRouter } from "next/navigation";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/theme-toggle";
 import { signIn } from "./server-actions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { createSupabaseBrowser } from "@/lib/supabase/client";

const LoginSchema = z.object({
  email: z.string().email({ message: "Enter a valid email." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

type LoginValues = z.infer<typeof LoginSchema>;

const SignUpSchema = z.object({
  email: z.string().email({ message: "Enter a valid email." }),
  password: z.string().min(6, { message: "At least 6 characters." }),
  full_name: z.string().max(120).optional().nullable(),
});
type SignUpValues = z.infer<typeof SignUpSchema>;

export default function LoginPage() {
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const router = useRouter();
  const [tab, setTab] = React.useState<"signin" | "signup">("signin");

  const form = useForm<LoginValues>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const sForm = useForm<SignUpValues>({
    resolver: zodResolver(SignUpSchema),
    defaultValues: { email: "", password: "", full_name: "" },
    mode: "onTouched",
  });

  // Supabase is configured now; no env checks needed

  const onSubmit = async (values: LoginValues) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await signIn(values);
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }
      router.push("/dashboard");
    } finally {
      setSubmitting(false);
    }
  };

  const onSignUp = async (values: SignUpValues) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const supabase = createSupabaseBrowser();
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: { emailRedirectTo: `${siteUrl}/auth/reset/confirm`, data: { full_name: values.full_name || undefined } },
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      if (data.session && data.user?.id) {
        await supabase.from("profiles").upsert({ id: data.user.id, full_name: values.full_name ?? null });
        router.push("/dashboard");
        return;
      }
      const { data: siData } = await supabase.auth.signInWithPassword({ email: values.email, password: values.password });
      if (siData?.user?.id) {
        await supabase.from("profiles").upsert({ id: siData.user.id, full_name: values.full_name ?? null });
        router.push("/dashboard");
        return;
      }
      // If confirmation is enforced
      setErrorMsg("Please check your email to confirm your account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh grid grid-rows-[auto,1fr] bg-background">
      <header className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="size-7 rounded-md bg-secondary text-secondary-foreground grid place-items-center text-[10px] font-bold leading-none">M</div>
          <span className="font-medium">Expense Dashboard</span>
        </div>
        <ThemeToggle />
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="grid gap-8 md:grid-cols-2">
          {/* Left: Auth Card with Tabs */}
          <Card className="self-center">
            <CardHeader>
              <CardTitle>Welcome</CardTitle>
              <CardDescription>Start by signing in or creating an account</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="w-full" defaultValue="signin">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="signin">Sign In</TabsTrigger>
                  <TabsTrigger value="signup">Sign Up</TabsTrigger>
                </TabsList>

                <div className="relative mt-4 min-h-[360px]">
                  {errorMsg && (
                    <div className="mb-4 text-sm rounded-md border p-3 text-destructive">{errorMsg}</div>
                  )}

                  <TabsContent
                    value="signin"
                    className="data-[state=inactive]:opacity-0 data-[state=inactive]:pointer-events-none data-[state=inactive]:absolute data-[state=inactive]:inset-0 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-top-1 transition-all duration-200"
                  >
                  <form className="grid gap-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
                    <div className="grid gap-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input id="email" type="email" placeholder="you@example.com" {...form.register("email")} />
                      {form.formState.errors.email && (
                        <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
                      )}
                    </div>

                    <div className="grid gap-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password">Password</Label>
                        <Link href="/auth/reset" className="text-xs underline underline-offset-4">Forgot password?</Link>
                      </div>
                      <Input id="password" type="password" placeholder="••••••••" {...form.register("password")} />
                      {form.formState.errors.password && (
                        <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
                      )}
                    </div>

                    <Button variant="secondary" type="submit" disabled={submitting} className="w-full">{submitting ? "Signing in…" : "Sign In"}</Button>

                    <div className="relative my-2">
                      <Separator />
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-card px-2 text-xs text-muted-foreground">Or continue with</div>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <Button variant="outline" type="button" disabled>G</Button>
                      <Button variant="outline" type="button" disabled></Button>
                      <Button variant="outline" type="button" disabled>f</Button>
                      <Button variant="outline" type="button" disabled>X</Button>
                    </div>
                  </form>
                  </TabsContent>

                  <TabsContent
                    value="signup"
                    className="data-[state=inactive]:opacity-0 data-[state=inactive]:pointer-events-none data-[state=inactive]:absolute data-[state=inactive]:inset-0 data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-top-1 transition-all duration-200"
                  >
                  <form className="grid gap-4" onSubmit={sForm.handleSubmit(onSignUp)} noValidate>
                    <div className="grid gap-2">
                      <Label htmlFor="s_email">Email Address</Label>
                      <Input id="s_email" type="email" placeholder="you@example.com" {...sForm.register("email")} />
                      {sForm.formState.errors.email && (
                        <p className="text-xs text-destructive">{sForm.formState.errors.email.message}</p>
                      )}
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="s_password">Password</Label>
                      <Input id="s_password" type="password" placeholder="••••••••" {...sForm.register("password")} />
                      {sForm.formState.errors.password && (
                        <p className="text-xs text-destructive">{sForm.formState.errors.password.message}</p>
                      )}
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="s_full">Full name (optional)</Label>
                      <Input id="s_full" type="text" placeholder="Jane Doe" {...sForm.register("full_name")} />
                    </div>

                    <Button variant="secondary" type="submit" disabled={submitting} className="w-full">{submitting ? "Creating…" : "Create account"}</Button>
                  </form>
                  </TabsContent>
                </div>
              </Tabs>
            </CardContent>
          </Card>

          {/* Right: Hero Panel */}
          <div className="relative hidden md:block rounded-2xl border overflow-hidden">
            {/* Light mode background */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-100 via-teal-200 to-white dark:hidden" />
            {/* Dark mode background */}
            <div className="absolute inset-0 hidden dark:block bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-700 via-teal-800 to-slate-900" />
            {/* Grid overlay */}
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(0,0,0,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,.08) 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
            <div className="relative p-8 h-full grid content-between">
              <div className="grid gap-4">
                <div className="rounded-xl bg-background/70 backdrop-blur border shadow-sm p-4 max-w-xs">
                  <div className="text-sm text-muted-foreground">Financial Plan</div>
                  <div className="text-2xl font-semibold">₹2,005.45</div>
                </div>
                <div className="rounded-xl bg-background/70 backdrop-blur border shadow-sm p-4 max-w-xs ml-16">
                  <div className="text-sm text-muted-foreground">Capital Allocations</div>
                  <div className="text-2xl font-semibold">₹17,366.00</div>
                </div>
              </div>
              <div>
                <h2 className="text-foreground text-2xl font-semibold">A Unified Hub for Smarter Financial Decision‑Making</h2>
                <p className="text-foreground/80 text-sm mt-2 max-w-md">Empower your finances with a unified command center — delivering deep insights and a 360° view of your economic world.</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
