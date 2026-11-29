// Server-only helper for the signed-in user.
import type { User } from "@supabase/supabase-js";
import { createClient } from "./supabase/server";

/**
 * Returns the signed-in user, or null. Uses getUser(), which verifies the token
 * with Supabase Auth — never getSession(), which trusts the cookie as-is.
 */
export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}
