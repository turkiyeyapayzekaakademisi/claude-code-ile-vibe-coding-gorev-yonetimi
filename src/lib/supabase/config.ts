// Shared Supabase settings for the server client and the proxy.
// Only the public URL and the publishable key are used; secret/service_role
// keys are never read anywhere.
import type { CookieOptionsWithName } from "@supabase/ssr";

function readEnv(name: "NEXT_PUBLIC_SUPABASE_URL" | "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Copy .env.example to .env.local and fill it in.`);
  }
  return value;
}

export function getSupabaseUrl(): string {
  return readEnv("NEXT_PUBLIC_SUPABASE_URL");
}

/** Refuses to start with a secret key: it bypasses RLS and must never be public. */
export function getSupabasePublishableKey(): string {
  const key = readEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  if (key.startsWith("sb_secret_")) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a secret key. Use the publishable key (sb_publishable_...).",
    );
  }
  return key;
}

/**
 * Session cookies are httpOnly: the session is only ever handled on the server
 * (Route Handlers + proxy), so browser JavaScript never needs to read it.
 */
export const SESSION_COOKIE_OPTIONS: CookieOptionsWithName = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};
