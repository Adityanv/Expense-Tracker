"use client";

import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/env";

export function createSupabaseBrowser() {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    // Return a dummy client shape? Prefer throwing so callers know to guard.
    throw new Error(
      "Supabase not configured. Provide NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
  return createBrowserClient(env.supabaseUrl, env.supabaseAnonKey);
}
