// Pure, framework-free task helpers. Kept side-effect free so they are easy to
// reason about and reuse when the data layer moves to the API in Stage 2.
import type {
  Priority,
  Task,
  TaskFilter,
  TaskInput,
  TaskPatch,
  TaskStats,
} from "./types";

export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 1000;

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Düşük",
  medium: "Orta",
  high: "Yüksek",
};

export const FILTER_LABELS: Record<TaskFilter, string> = {
  all: "Tümü",
  pending: "Bekleyen",
  completed: "Tamamlanan",
};

export type TaskInputErrors = Partial<Record<"title" | "description", string>>;

/** Trims text fields and turns an empty description into null. */
export function normalizeTaskInput(input: TaskInput): TaskInput {
  const description = input.description?.trim() ?? "";
  return {
    title: input.title.trim(),
    description: description === "" ? null : description,
    priority: input.priority,
  };
}

/** Returns user-facing (Turkish) error messages; empty object means valid. */
export function validateTaskInput(input: TaskInput): TaskInputErrors {
  const { title, description } = normalizeTaskInput(input);
  const errors: TaskInputErrors = {};

  if (title.length === 0) {
    errors.title = "Başlık boş bırakılamaz.";
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.title = `Başlık en fazla ${TITLE_MAX_LENGTH} karakter olabilir.`;
  }

  if (description !== null && description.length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `Açıklama en fazla ${DESCRIPTION_MAX_LENGTH} karakter olabilir.`;
  }

  return errors;
}

export function hasErrors(errors: TaskInputErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** crypto.randomUUID is only available in secure contexts; fall back otherwise. */
export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createTask(input: TaskInput, now: Date = new Date()): Task {
  const timestamp = now.toISOString();
  return {
    id: createId(),
    ...normalizeTaskInput(input),
    completed: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

/** New tasks go first so the list stays ordered newest to oldest. */
export function addTask(tasks: readonly Task[], task: Task): Task[] {
  return [task, ...tasks];
}

export function updateTask(
  tasks: readonly Task[],
  id: string,
  patch: TaskPatch,
  now: Date = new Date(),
): Task[] {
  return tasks.map((task) =>
    task.id === id ? { ...task, ...patch, updatedAt: now.toISOString() } : task,
  );
}

export function removeTask(tasks: readonly Task[], id: string): Task[] {
  return tasks.filter((task) => task.id !== id);
}

export function filterTasks(tasks: readonly Task[], filter: TaskFilter): Task[] {
  switch (filter) {
    case "pending":
      return tasks.filter((task) => !task.completed);
    case "completed":
      return tasks.filter((task) => task.completed);
    case "all":
      return [...tasks];
  }
}

export function getTaskStats(tasks: readonly Task[]): TaskStats {
  const completed = tasks.filter((task) => task.completed).length;
  return { total: tasks.length, pending: tasks.length - completed, completed };
}
