import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { SignOutButton } from "@/components/sign-out-button";
import { DashboardOverview } from "./overview";

export default async function DashboardPage() {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch profile to get user's full name
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();
  const displayName = profile?.full_name?.trim() || user.email;

  return (
    <div className="min-h-dvh grid grid-rows-[auto,1fr] bg-background">
      <header className="container max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Hello, {displayName}</h1>
          <p className="text-muted-foreground">Overview of your spending and income.</p>
        </div>
        <SignOutButton />
      </header>

      <main className="container max-w-7xl mx-auto px-4 py-10">
        <DashboardOverview />
      </main>
    </div>
  );
}
