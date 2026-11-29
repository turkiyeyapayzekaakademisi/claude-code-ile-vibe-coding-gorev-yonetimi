"use client";

// Data layer for the UI: every read and write goes through /api/tasks.
// Updates are pessimistic: local state changes only after the server confirms,
// using the Task the server returned. Errors become a user-facing notice built
// from fixed Turkish messages (see tasks-api.ts).
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createTaskRequest,
  deleteTaskRequest,
  fetchTasks,
  getErrorKind,
  getErrorMessage,
  updateTaskRequest,
  type TaskAction,
} from "./tasks-api";
import { getTaskStats } from "./task-utils";
import type { Task, TaskInput, TaskPatch } from "./types";

export type LoadState = "loading" | "ready" | "error";

export function useTasks() {
  const router = useRouter();

  /** The session is gone (expired or signed out elsewhere): go to the login page. */
  const redirectIfUnauthorized = useCallback(
    (error: unknown): boolean => {
      if (getErrorKind(error) !== "unauthorized") return false;
      router.replace("/giris");
      router.refresh();
      return true;
    },
    [router],
  );

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(() => new Set());

  // Mirrors of state read inside async actions, so callbacks stay stable and
  // never act on a stale snapshot.
  const tasksRef = useRef(tasks);
  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);
  const busyRef = useRef(new Set<string>());

  const setBusy = useCallback((id: string, busy: boolean) => {
    if (busy) busyRef.current.add(id);
    else busyRef.current.delete(id);
    setBusyIds(new Set(busyRef.current));
  }, []);

  // Bumped by reload() to fetch the list again ("Tekrar dene").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchTasks().then(
      (loaded) => {
        if (cancelled) return;
        setTasks(loaded);
        setLoadState("ready");
      },
      (error: unknown) => {
        if (cancelled || redirectIfUnauthorized(error)) return;
        setLoadError(getErrorMessage(error, "load"));
        setLoadState("error");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [reloadKey, redirectIfUnauthorized]);

  const reload = useCallback(() => {
    setLoadState("loading");
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }, []);

  const handleError = useCallback((error: unknown, action: TaskAction, id?: string) => {
    if (redirectIfUnauthorized(error)) return;
    setNotice(getErrorMessage(error, action));
    // The task no longer exists on the server: drop the stale local copy.
    if (id && getErrorKind(error) === "not-found") {
      setTasks((prev) => prev.filter((task) => task.id !== id));
    }
  }, [redirectIfUnauthorized]);

  const replaceTask = useCallback((updated: Task) => {
    setTasks((prev) => prev.map((task) => (task.id === updated.id ? updated : task)));
  }, []);

  const addTask = useCallback(
    async (input: TaskInput): Promise<boolean> => {
      try {
        const created = await createTaskRequest(input);
        setTasks((prev) => [created, ...prev]);
        setNotice(null);
        return true;
      } catch (error) {
        handleError(error, "create");
        return false;
      }
    },
    [handleError],
  );

  /** Shared runner for row actions: blocks duplicate requests for the same task. */
  const runRowAction = useCallback(
    async (id: string, action: TaskAction, request: () => Promise<void>): Promise<boolean> => {
      if (busyRef.current.has(id)) return false;
      setBusy(id, true);
      try {
        await request();
        setNotice(null);
        return true;
      } catch (error) {
        handleError(error, action, id);
        return false;
      } finally {
        setBusy(id, false);
      }
    },
    [handleError, setBusy],
  );

  const updateTask = useCallback(
    (id: string, patch: TaskPatch) =>
      runRowAction(id, "update", async () => replaceTask(await updateTaskRequest(id, patch))),
    [replaceTask, runRowAction],
  );

  const toggleTask = useCallback(
    (id: string) => {
      const target = tasksRef.current.find((task) => task.id === id);
      if (!target) return Promise.resolve(false);
      return runRowAction(id, "toggle", async () =>
        replaceTask(await updateTaskRequest(id, { completed: !target.completed })),
      );
    },
    [replaceTask, runRowAction],
  );

  const deleteTask = useCallback(
    (id: string) =>
      runRowAction(id, "delete", async () => {
        await deleteTaskRequest(id);
        setTasks((prev) => prev.filter((task) => task.id !== id));
      }),
    [runRowAction],
  );

  const dismissNotice = useCallback(() => setNotice(null), []);

  const stats = useMemo(() => getTaskStats(tasks), [tasks]);

  return {
    tasks,
    stats,
    loadState,
    loadError,
    notice,
    busyIds,
    reload,
    dismissNotice,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
  };
}
