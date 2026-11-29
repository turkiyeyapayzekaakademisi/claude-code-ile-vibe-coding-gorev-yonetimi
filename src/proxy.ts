// Next.js 16 Proxy (formerly "middleware"). Runs before every matched request:
//   1. Refreshes the Supabase session and writes updated cookies to the response.
//   2. Redirects for UX only: signed-out "/" → "/giris", signed-in auth pages → "/".
// Real protection lives in the API (401/404) and in database RLS, not here.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_OPTIONS,
  getSupabasePublishableKey,
  getSupabaseUrl,
} from "@/lib/supabase/config";

const AUTH_PAGES = new Set(["/giris", "/kayit"]);
const PROTECTED_PAGES = new Set(["/"]);

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(getSupabaseUrl(), getSupabasePublishableKey(), {
    cookieOptions: SESSION_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        // Make refreshed tokens visible to this request's handlers and to the browser.
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getUser() validates the token with Supabase Auth and refreshes it if needed.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  let redirectTo: string | null = null;
  if (!user && PROTECTED_PAGES.has(pathname)) redirectTo = "/giris";
  if (user && AUTH_PAGES.has(pathname)) redirectTo = "/";

  if (redirectTo) {
    const redirect = NextResponse.redirect(new URL(redirectTo, request.url));
    // Keep any refreshed session cookies on the redirect response.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  // Everything except static assets. /api is included for session refresh only
  // (no redirects there: the API answers 401 itself).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
