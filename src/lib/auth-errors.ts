// Maps Supabase Auth errors to fixed, user-friendly Turkish API responses.
// Raw Supabase messages are logged on the server only, never sent to the client.
import type { AuthError } from "@supabase/supabase-js";
import { errorResponse, serverErrorResponse } from "./validation";

export const INVALID_CREDENTIALS_MESSAGE = "E-posta veya şifre hatalı.";

const RATE_LIMIT_CODES = new Set(["over_request_rate_limit", "over_email_send_rate_limit"]);

export function authErrorResponse(operation: "signUp" | "signIn" | "signOut", error: AuthError): Response {
  if (error.status === 429 || (error.code && RATE_LIMIT_CODES.has(error.code))) {
    return errorResponse("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.", 429);
  }

  switch (error.code) {
    case "invalid_credentials":
      return errorResponse(INVALID_CREDENTIALS_MESSAGE, 400);
    case "user_already_exists":
    case "email_exists":
      return errorResponse("Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyin.", 400);
    case "weak_password":
      return errorResponse("Şifre çok zayıf. Daha uzun ya da farklı bir şifre seçin.", 400);
    case "email_address_invalid":
      return errorResponse("Geçerli bir e-posta adresi girin.", 400);
    case "email_not_confirmed":
      return errorResponse("E-posta adresiniz henüz doğrulanmamış.", 400);
    case "signup_disabled":
    case "email_provider_disabled":
      return errorResponse("Şu anda yeni kayıt alınmıyor.", 400);
  }

  console.error(`[auth] ${operation} failed:`, error.code, error.status, error.message);
  return serverErrorResponse();
}
