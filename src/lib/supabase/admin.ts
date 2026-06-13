import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/** Service-role Supabase client. Bypasses Row Level Security.
 *
 *  SERVER-ONLY. Used to read/write proposals from the public (unauthenticated)
 *  proposal page and webhooks. Never import this into a client component.
 *  Always scope queries explicitly (e.g. by public_id) — RLS does not protect you here. */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  }
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
