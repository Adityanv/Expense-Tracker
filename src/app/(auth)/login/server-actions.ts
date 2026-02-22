"use server";

import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function signIn(values: unknown): Promise<{ ok?: true; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured." };
  }

  const parsed = LoginSchema.safeParse(values);
  if (!parsed.success) {
    return { error: "Invalid input." };
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user?.id) {
    await supabase.from("profiles").upsert({ id: user.id });
  }

  return { ok: true };
}
