// Server-side request validation for the /api/tasks Route Handlers.
// Hand-written (no Zod) because adding dependencies is out of scope for this
// step. Every function takes `unknown` and narrows it; nothing from the client
// is trusted. Unknown body fields are ignored (never copied into a task), so
// only the allow-listed fields can ever reach the store.
import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from "./task-utils";
import {
  PRIORITIES,
  TASK_FILTERS,
  type Priority,
  type TaskFilter,
  type TaskInput,
  type TaskPatch,
} from "./types";

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

const ok = <T>(value: T): ValidationResult<T> => ({ ok: true, value });
const fail = <T>(error: string): ValidationResult<T> => ({ ok: false, error });

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reads the request body as a JSON object. Rejects malformed JSON, an empty
 * body and any JSON value that is not an object (array, string, null, ...).
 */
export async function readJsonObject(
  request: Request,
): Promise<ValidationResult<Record<string, unknown>>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("İstek gövdesi geçerli bir JSON değil.");
  }
  if (!isPlainObject(body)) {
    return fail("İstek gövdesi bir JSON nesnesi olmalıdır.");
  }
  return ok(body);
}

function parseTitle(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return fail("Başlık zorunludur ve metin olmalıdır.");
  }
  const title = value.trim();
  if (title.length === 0) {
    return fail("Başlık boş bırakılamaz.");
  }
  if (title.length > TITLE_MAX_LENGTH) {
    return fail(`Başlık en fazla ${TITLE_MAX_LENGTH} karakter olabilir.`);
  }
  return ok(title);
}

/** Accepts string, null or undefined; an empty/whitespace string becomes null. */
function parseDescription(value: unknown): ValidationResult<string | null> {
  if (value === undefined || value === null) {
    return ok(null);
  }
  if (typeof value !== "string") {
    return fail("Açıklama metin olmalıdır.");
  }
  const description = value.trim();
  if (description.length > DESCRIPTION_MAX_LENGTH) {
    return fail(`Açıklama en fazla ${DESCRIPTION_MAX_LENGTH} karakter olabilir.`);
  }
  return ok(description === "" ? null : description);
}

function parsePriority(value: unknown): ValidationResult<Priority> {
  if (typeof value === "string" && (PRIORITIES as readonly string[]).includes(value)) {
    return ok(value as Priority);
  }
  return fail("Öncelik zorunludur ve 'low', 'medium' veya 'high' olmalıdır.");
}

/** POST body: { title, description?, priority } — priority is required (no default). */
export function parseCreateTaskBody(body: Record<string, unknown>): ValidationResult<TaskInput> {
  const title = parseTitle(body.title);
  if (!title.ok) return fail(title.error);

  const description = parseDescription(body.description);
  if (!description.ok) return fail(description.error);

  const priority = parsePriority(body.priority);
  if (!priority.ok) return fail(priority.error);

  return ok({ title: title.value, description: description.value, priority: priority.value });
}

/** PATCH body: any non-empty subset of { title, description, priority, completed }. */
export function parseUpdateTaskBody(body: Record<string, unknown>): ValidationResult<TaskPatch> {
  const patch: TaskPatch = {};

  if ("title" in body) {
    const title = parseTitle(body.title);
    if (!title.ok) return fail(title.error);
    patch.title = title.value;
  }

  if ("description" in body) {
    const description = parseDescription(body.description);
    if (!description.ok) return fail(description.error);
    patch.description = description.value;
  }

  if ("priority" in body) {
    const priority = parsePriority(body.priority);
    if (!priority.ok) return fail(priority.error);
    patch.priority = priority.value;
  }

  if ("completed" in body) {
    if (typeof body.completed !== "boolean") {
      return fail("Tamamlanma durumu true veya false olmalıdır.");
    }
    patch.completed = body.completed;
  }

  if (Object.keys(patch).length === 0) {
    return fail("Güncellenecek alan yok. İzinli alanlar: title, description, priority, completed.");
  }
  return ok(patch);
}

/** Query string ?status=all|pending|completed; missing means "all". */
export function parseStatusFilter(value: string | null): ValidationResult<TaskFilter> {
  if (value === null) {
    return ok("all");
  }
  if ((TASK_FILTERS as readonly string[]).includes(value)) {
    return ok(value as TaskFilter);
  }
  return fail("Geçersiz durum filtresi. Kullanılabilir değerler: all, pending, completed.");
}

export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
/** bcrypt (used by Supabase Auth) ignores bytes after 72. */
export const PASSWORD_MAX_LENGTH = 72;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface Credentials {
  email: string;
  password: string;
}

/** Body of /api/auth/giris and /api/auth/kayit: { email, password }. Other fields are ignored. */
export function parseCredentials(body: Record<string, unknown>): ValidationResult<Credentials> {
  if (typeof body.email !== "string") {
    return fail("E-posta zorunludur.");
  }
  const email = body.email.trim().toLowerCase();
  if (email.length === 0) {
    return fail("E-posta boş bırakılamaz.");
  }
  if (email.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(email)) {
    return fail("Geçerli bir e-posta adresi girin.");
  }

  // Passwords are never trimmed: spaces are valid characters.
  if (typeof body.password !== "string" || body.password.length === 0) {
    return fail("Şifre zorunludur.");
  }
  if (body.password.length < PASSWORD_MIN_LENGTH) {
    return fail(`Şifre en az ${PASSWORD_MIN_LENGTH} karakter olmalıdır.`);
  }
  if (body.password.length > PASSWORD_MAX_LENGTH) {
    return fail(`Şifre en fazla ${PASSWORD_MAX_LENGTH} karakter olabilir.`);
  }

  return ok({ email, password: body.password });
}

/** Consistent error body for every API failure: { "error": "message" }. */
export function errorResponse(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

/** 401 when there is no valid session. */
export function unauthorizedResponse(): Response {
  return errorResponse("Oturum açmanız gerekiyor.", 401);
}

/** 500 for unexpected (e.g. database) failures; details stay in the server log. */
export function serverErrorResponse(): Response {
  return errorResponse("Sunucu hatası. Lütfen tekrar deneyin.", 500);
}
