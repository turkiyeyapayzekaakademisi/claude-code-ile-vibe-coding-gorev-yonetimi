// POST /api/auth/giris { email, password } → 200 { email } | 400 / 429 { error }
// Wrong email and wrong password get the same message, so accounts are not revealed.
import { INVALID_CREDENTIALS_MESSAGE, authErrorResponse } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/server";
import { errorResponse, readJsonObject, serverErrorResponse } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body.ok) return errorResponse(body.error, 400);

  const { email, password } = body.value;
  // Only check presence here: length rules would hint at what is wrong.
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return errorResponse("E-posta ve şifre zorunludur.", 400);
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return authErrorResponse("signIn", error);
    if (!data.session) return errorResponse(INVALID_CREDENTIALS_MESSAGE, 400);

    return Response.json({ email: data.user.email });
  } catch (error) {
    console.error("[auth] signIn threw:", error);
    return serverErrorResponse();
  }
}
