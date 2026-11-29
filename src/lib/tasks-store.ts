// Data layer: Supabase PostgreSQL (public.tasks).
// Stage 4b: every function takes the signed-in user's id (from the session,
// never from the request body) and scopes every query to it. This is the
// application-layer check; RLS (user_id = auth.uid()) independently enforces
// the same rule in the database. Inputs are expected to be validated already
// (see validation.ts); the database CHECK constraints are a second safety net.
import { createClient } from "./supabase/server";
import type { Priority, Task, TaskFilter, TaskInput, TaskPatch } from "./types";

/** Row shape of public.tasks (snake_case, as stored in Postgres). */
interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  priority: Priority;
  completed: boolean;
  created_at: string;
  updated_at: string;
}

const COLUMNS = "id, title, description, priority, completed, created_at, updated_at";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    completed: row.completed,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Logs the details on the server only; callers (and clients) get a generic error. */
function fail(operation: string, error: unknown): never {
  console.error(`[tasks-store] ${operation} failed:`, error);
  throw new Error("Database request failed");
}

/** Returns tasks newest first, optionally filtered by completion status. */
export async function listTasks(userId: string, filter: TaskFilter = "all"): Promise<Task[]> {
  const supabase = await createClient();
  let query = supabase
    .from("tasks")
    .select(COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (filter !== "all") {
    query = query.eq("completed", filter === "completed");
  }

  const { data, error } = await query.overrideTypes<TaskRow[], { merge: false }>();
  if (error) fail("listTasks", error);
  return data.map(toTask);
}

/** Expects already validated input. id and timestamps come from the database. */
export async function createTask(userId: string, input: TaskInput): Promise<Task> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: userId,
      title: input.title,
      description: input.description,
      priority: input.priority,
    })
    .select(COLUMNS)
    .single<TaskRow>();
  if (error) fail("createTask", error);
  return toTask(data);
}

/** Expects an already validated patch. Returns null when the task does not exist or belongs to someone else. */
export async function updateTask(userId: string, id: string, patch: TaskPatch): Promise<Task | null> {
  if (!UUID_PATTERN.test(id)) return null;

  // Explicit field mapping: only allow-listed columns can ever be written.
  const changes: Partial<Pick<TaskRow, "title" | "description" | "priority" | "completed">> = {};
  if (patch.title !== undefined) changes.title = patch.title;
  if (patch.description !== undefined) changes.description = patch.description;
  if (patch.priority !== undefined) changes.priority = patch.priority;
  if (patch.completed !== undefined) changes.completed = patch.completed;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update(changes)
    .eq("id", id)
    .eq("user_id", userId)
    .select(COLUMNS)
    .maybeSingle<TaskRow>();
  if (error) fail("updateTask", error);
  return data ? toTask(data) : null;
}

/** Returns false when the task does not exist or belongs to someone else. */
export async function deleteTask(userId: string, id: string): Promise<boolean> {
  if (!UUID_PATTERN.test(id)) return false;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id");
  if (error) fail("deleteTask", error);
  return data.length > 0;
}
