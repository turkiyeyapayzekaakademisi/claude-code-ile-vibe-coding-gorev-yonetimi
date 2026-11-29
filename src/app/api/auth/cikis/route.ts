// POST /api/auth/cikis → 204. Clears the session cookies.
import { authErrorResponse } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/validation";

export async function POST() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) return authErrorResponse("signOut", error);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("[auth] signOut threw:", error);
    return serverErrorResponse();
  }
}
