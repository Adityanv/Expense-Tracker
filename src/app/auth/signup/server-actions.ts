"use server";

import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const SignUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string().max(120).optional().nullable(),
});

const REDIRECT_BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function signUp(values: unknown): Promise<{ ok?: true; needsEmailConfirm?: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not configured." };

  const parsed = SignUpSchema.safeParse(values);
  if (!parsed.success) return { error: "Invalid input." };

  const supabase = await createSupabaseServer();
  const { email, password, full_name } = parsed.data;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${REDIRECT_BASE}/auth/callback`,
      data: { full_name: full_name ?? undefined },
    },
  });
  if (error) return { error: error.message };

  // If confirmations OFF, we get a session; upsert profile and finish
  if (data.session && data.user?.id) {
    await supabase.from("profiles").upsert({ id: data.user.id, full_name: full_name ?? null });
    return { ok: true };
  }

  // If confirmations ON, try immediate sign-in to support direct navigation when allowed
  const { data: siData, error: siError } = await supabase.auth.signInWithPassword({ email, password });
  if (!siError && siData.user?.id) {
    await supabase.from("profiles").upsert({ id: siData.user.id, full_name: full_name ?? null });
    return { ok: true };
  }

  // Otherwise, require email confirmation
  return { ok: true, needsEmailConfirm: true };
}
