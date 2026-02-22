 import { cookies } from "next/headers";
 import { createServerClient } from "@supabase/ssr";
 import { env } from "@/lib/env";

 export async function createSupabaseServer() {
   if (!env.supabaseUrl || !env.supabaseAnonKey) {
     throw new Error(
       "Supabase not configured. Provide NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
     );
   }

   const cookieStore = await cookies();

   return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
     cookies: {
       get(name: string) {
         return cookieStore.get(name)?.value;
       },
       set(name: string, value: string, options: any) {
         cookieStore.set({ name, value, ...options });
       },
       remove(name: string, options: any) {
         cookieStore.set({ name, value: "", ...options });
       },
     },
   });
 }
