// Shared domain types. Single source of truth for Task and Priority.

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const TASK_FILTERS = ["all", "pending", "completed"] as const;
export type TaskFilter = (typeof TASK_FILTERS)[number];

export interface Task {
  /** Unique identifier (UUID). */
  id: string;
  /** Required, 1–120 characters after trimming. */
  title: string;
  /** Optional, at most 1000 characters; null when empty. */
  description: string | null;
  priority: Priority;
  completed: boolean;
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
}

/** Fields a user provides when creating or editing a task. */
export interface TaskInput {
  title: string;
  description: string | null;
  priority: Priority;
}

/** Fields that may be changed on an existing task (mirrors the PATCH allow-list). */
export type TaskPatch = Partial<Pick<Task, "title" | "description" | "priority" | "completed">>;

export interface TaskStats {
  total: number;
  pending: number;
  completed: number;
}
