// POST /api/auth/kayit { email, password }
//   → 201 { email }                     account created and signed in (email confirmation is off)
//   → 200 { needsConfirmation: true }   if email confirmation is turned on later
//   → 400 / 429 { error }
import { authErrorResponse } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/server";
import {
  errorResponse,
  parseCredentials,
  readJsonObject,
  serverErrorResponse,
} from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body.ok) return errorResponse(body.error, 400);

  const credentials = parseCredentials(body.value);
  if (!credentials.ok) return errorResponse(credentials.error, 400);

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp(credentials.value);
    if (error) return authErrorResponse("signUp", error);

    // Session cookies are written by the server client's setAll().
    if (!data.session) {
      return Response.json({ needsConfirmation: true });
    }
    return Response.json({ email: data.user?.email ?? credentials.value.email }, { status: 201 });
  } catch (error) {
    console.error("[auth] signUp threw:", error);
    return serverErrorResponse();
  }
}
