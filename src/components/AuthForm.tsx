"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import AlertMessage from "./AlertMessage";

type Mode = "login" | "signup";

interface FieldErrors {
  email?: string;
  password?: string;
  passwordConfirm?: string;
}

// Mirrors the server rules in validation.ts (the server re-checks everything).
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COPY = {
  login: {
    endpoint: "/api/auth/giris",
    submit: "Giriş yap",
    submitting: "Giriş yapılıyor…",
    switchText: "Hesabınız yok mu?",
    switchLink: "Kayıt olun",
    switchHref: "/kayit",
  },
  signup: {
    endpoint: "/api/auth/kayit",
    submit: "Kayıt ol",
    submitting: "Hesap oluşturuluyor…",
    switchText: "Zaten hesabınız var mı?",
    switchLink: "Giriş yapın",
    switchHref: "/giris",
  },
} as const;

const inputClass =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-600/20 aria-invalid:border-red-500 aria-invalid:ring-red-500/20";

function validate(mode: Mode, email: string, password: string, passwordConfirm: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmed = email.trim();

  if (!trimmed) errors.email = "E-posta boş bırakılamaz.";
  else if (!EMAIL_PATTERN.test(trimmed)) errors.email = "Geçerli bir e-posta adresi girin.";

  if (!password) {
    errors.password = "Şifre boş bırakılamaz.";
  } else if (mode === "signup") {
    if (password.length < PASSWORD_MIN_LENGTH) {
      errors.password = `Şifre en az ${PASSWORD_MIN_LENGTH} karakter olmalıdır.`;
    } else if (password.length > PASSWORD_MAX_LENGTH) {
      errors.password = `Şifre en fazla ${PASSWORD_MAX_LENGTH} karakter olabilir.`;
    }
  }

  if (mode === "signup" && !errors.password && password !== passwordConfirm) {
    errors.passwordConfirm = "Şifreler eşleşmiyor.";
  }
  return errors;
}

/** Reads `{ error }` from an API failure; falls back to a fixed message. */
async function readError(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") {
      return body.error;
    }
  } catch {
    // Not JSON: use the fallback below.
  }
  return "Beklenmeyen bir sorun oluştu. Lütfen biraz sonra tekrar deneyin.";
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const id = useId();
  const router = useRouter();
  const copy = COPY[mode];
  const isSignup = mode === "signup";

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setServerError(null);
    setInfo(null);
    const nextErrors = validate(mode, email, password, passwordConfirm);
    setErrors(nextErrors);
    if (nextErrors.email) return emailRef.current?.focus();
    if (nextErrors.password) return passwordRef.current?.focus();
    if (nextErrors.passwordConfirm) return confirmRef.current?.focus();

    setIsSubmitting(true);
    try {
      // passwordConfirm is a browser-only check and is never sent.
      const response = await fetch(copy.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!response.ok) {
        setServerError(await readError(response));
        setPassword("");
        setPasswordConfirm("");
        passwordRef.current?.focus();
        return;
      }

      const body: unknown = await response.json().catch(() => null);
      if (typeof body === "object" && body !== null && "needsConfirmation" in body) {
        setInfo("Hesabınız oluşturuldu. Giriş yapmadan önce e-postanızdaki bağlantıyı onaylayın.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setServerError("Sunucuya ulaşılamıyor. Bağlantınızı kontrol edip tekrar deneyin.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {serverError && <AlertMessage message={serverError} />}
      {info && (
        <p role="status" className="rounded-xl border border-navy-200 bg-navy-50 px-4 py-3 text-sm text-navy-800">
          {info}
        </p>
      )}

      <div>
        <label htmlFor={`${id}-email`} className="block text-sm font-medium text-slate-700">
          E-posta
        </label>
        <input
          ref={emailRef}
          id={`${id}-email`}
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? `${id}-email-error` : undefined}
          placeholder="ornek@eposta.com"
          className={inputClass}
        />
        {errors.email && (
          <p id={`${id}-email-error`} role="alert" className="mt-1 text-sm text-red-600">
            {errors.email}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-password`} className="block text-sm font-medium text-slate-700">
          Şifre
        </label>
        <input
          ref={passwordRef}
          id={`${id}-password`}
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={
            errors.password ? `${id}-password-error` : isSignup ? `${id}-password-hint` : undefined
          }
          className={inputClass}
        />
        {errors.password ? (
          <p id={`${id}-password-error`} role="alert" className="mt-1 text-sm text-red-600">
            {errors.password}
          </p>
        ) : (
          isSignup && (
            <p id={`${id}-password-hint`} className="mt-1 text-xs text-slate-500">
              En az {PASSWORD_MIN_LENGTH} karakter.
            </p>
          )
        )}
      </div>

      {isSignup && (
        <div>
          <label htmlFor={`${id}-confirm`} className="block text-sm font-medium text-slate-700">
            Şifre (tekrar)
          </label>
          <input
            ref={confirmRef}
            id={`${id}-confirm`}
            type="password"
            autoComplete="new-password"
            value={passwordConfirm}
            onChange={(event) => setPasswordConfirm(event.target.value)}
            aria-invalid={errors.passwordConfirm ? true : undefined}
            aria-describedby={errors.passwordConfirm ? `${id}-confirm-error` : undefined}
            className={inputClass}
          />
          {errors.passwordConfirm && (
            <p id={`${id}-confirm-error`} role="alert" className="mt-1 text-sm text-red-600">
              {errors.passwordConfirm}
            </p>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 disabled:cursor-wait disabled:opacity-70"
      >
        {isSubmitting ? copy.submitting : copy.submit}
      </button>

      <p className="text-center text-sm text-slate-600">
        {copy.switchText}{" "}
        <Link
          href={copy.switchHref}
          className="font-medium text-navy-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
        >
          {copy.switchLink}
        </Link>
      </p>
    </form>
  );
}
