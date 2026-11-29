// Client-side access to the /api/tasks Route Handlers.
// Failures are reduced to a small set of kinds; the server's raw error text and
// status codes are never passed on, so the UI can only show the fixed,
// user-friendly Turkish messages defined below.
import { PRIORITIES, type Task, type TaskInput, type TaskPatch } from "./types";

const BASE_URL = "/api/tasks";

export type TaskApiErrorKind = "network" | "invalid" | "unauthorized" | "not-found" | "server";

export class TaskApiError extends Error {
  readonly kind: TaskApiErrorKind;

  constructor(kind: TaskApiErrorKind) {
    super(`Task API request failed: ${kind}`);
    this.name = "TaskApiError";
    this.kind = kind;
  }
}

export type TaskAction = "load" | "create" | "update" | "toggle" | "delete";

const ACTION_MESSAGES: Record<TaskAction, string> = {
  load: "Görevler yüklenemedi.",
  create: "Görev eklenemedi.",
  update: "Görev güncellenemedi.",
  toggle: "Görevin durumu değiştirilemedi.",
  delete: "Görev silinemedi.",
};

const REASON_MESSAGES: Record<TaskApiErrorKind, string> = {
  network: "Sunucuya ulaşılamıyor. Bağlantınızı kontrol edip tekrar deneyin.",
  invalid: "Girilen bilgiler kabul edilmedi. Alanları kontrol edip tekrar deneyin.",
  unauthorized: "Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.",
  "not-found": "Bu görev artık mevcut değil; listeden kaldırıldı.",
  server: "Beklenmeyen bir sorun oluştu. Lütfen biraz sonra tekrar deneyin.",
};

export function getErrorKind(error: unknown): TaskApiErrorKind {
  return error instanceof TaskApiError ? error.kind : "server";
}

/** User-facing message for a failed action. Never includes server text or status codes. */
export function getErrorMessage(error: unknown, action: TaskAction): string {
  return `${ACTION_MESSAGES[action]} ${REASON_MESSAGES[getErrorKind(error)]}`;
}

function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.title === "string" &&
    (v.description === null || typeof v.description === "string") &&
    typeof v.priority === "string" &&
    (PRIORITIES as readonly string[]).includes(v.priority) &&
    typeof v.completed === "boolean" &&
    typeof v.createdAt === "string" &&
    typeof v.updatedAt === "string"
  );
}

function kindForStatus(status: number): TaskApiErrorKind {
  if (status === 400) return "invalid";
  if (status === 401) return "unauthorized";
  if (status === 404) return "not-found";
  return "server";
}

async function send(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      cache: "no-store",
      headers: init.body ? { "Content-Type": "application/json" } : undefined,
    });
  } catch {
    throw new TaskApiError("network");
  }
  if (!response.ok) {
    throw new TaskApiError(kindForStatus(response.status));
  }
  return response;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new TaskApiError("server");
  }
}

async function readTask(response: Response): Promise<Task> {
  const body = await readJson(response);
  if (!isTask(body)) throw new TaskApiError("server");
  return body;
}

function taskUrl(id: string): string {
  return `${BASE_URL}/${encodeURIComponent(id)}`;
}

export async function fetchTasks(): Promise<Task[]> {
  const body = await readJson(await send(BASE_URL));
  if (!Array.isArray(body) || !body.every(isTask)) {
    throw new TaskApiError("server");
  }
  return body;
}

export async function createTaskRequest(input: TaskInput): Promise<Task> {
  return readTask(await send(BASE_URL, { method: "POST", body: JSON.stringify(input) }));
}

export async function updateTaskRequest(id: string, patch: TaskPatch): Promise<Task> {
  return readTask(await send(taskUrl(id), { method: "PATCH", body: JSON.stringify(patch) }));
}

export async function deleteTaskRequest(id: string): Promise<void> {
  await send(taskUrl(id), { method: "DELETE" });
}
