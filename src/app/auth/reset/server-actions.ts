"use server";

import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const ResetSchema = z.object({
  email: z.string().email(),
});

const REDIRECT_BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function sendReset(values: unknown): Promise<{ ok?: true; error?: string }> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not configured." };

  const parsed = ResetSchema.safeParse(values);
  if (!parsed.success) return { error: "Invalid input." };

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${REDIRECT_BASE}/auth/callback`,
  });

  if (error) return { error: error.message };
  return { ok: true };
}
