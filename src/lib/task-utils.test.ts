import { describe, expect, it } from "vitest";
import {
  TITLE_MAX_LENGTH,
  filterTasks,
  getTaskStats,
  hasErrors,
  normalizeTaskInput,
  validateTaskInput,
} from "./task-utils";
import type { Task, TaskInput } from "./types";

function makeTask(id: string, completed: boolean): Task {
  return {
    id,
    title: `Görev ${id}`,
    description: null,
    priority: "medium",
    completed,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

const tasks: Task[] = [
  makeTask("1", false),
  makeTask("2", true),
  makeTask("3", false),
  makeTask("4", true),
];

function input(title: string): TaskInput {
  return { title, description: null, priority: "medium" };
}

describe("filterTasks", () => {
  it("returns every task for 'all'", () => {
    expect(filterTasks(tasks, "all").map((t) => t.id)).toEqual(["1", "2", "3", "4"]);
  });

  it("returns only incomplete tasks for 'pending', preserving order", () => {
    expect(filterTasks(tasks, "pending").map((t) => t.id)).toEqual(["1", "3"]);
  });

  it("returns only completed tasks for 'completed', preserving order", () => {
    expect(filterTasks(tasks, "completed").map((t) => t.id)).toEqual(["2", "4"]);
  });

  it("returns an empty array for an empty list with every filter", () => {
    expect(filterTasks([], "all")).toEqual([]);
    expect(filterTasks([], "pending")).toEqual([]);
    expect(filterTasks([], "completed")).toEqual([]);
  });

  it("returns an empty array when nothing matches", () => {
    const allDone = [makeTask("a", true)];
    expect(filterTasks(allDone, "pending")).toEqual([]);
  });

  it("does not mutate the input and returns a new array for 'all'", () => {
    const snapshot = structuredClone(tasks);
    const result = filterTasks(tasks, "all");
    expect(result).not.toBe(tasks);
    result.pop();
    expect(tasks).toEqual(snapshot);
  });
});

describe("getTaskStats", () => {
  it("counts total, pending and completed tasks", () => {
    expect(getTaskStats(tasks)).toEqual({ total: 4, pending: 2, completed: 2 });
  });

  it("returns zeros for an empty list", () => {
    expect(getTaskStats([])).toEqual({ total: 0, pending: 0, completed: 0 });
  });

  it("matches the lengths of the filtered lists", () => {
    const stats = getTaskStats(tasks);
    expect(stats.pending).toBe(filterTasks(tasks, "pending").length);
    expect(stats.completed).toBe(filterTasks(tasks, "completed").length);
    expect(stats.total).toBe(filterTasks(tasks, "all").length);
  });
});

describe("validateTaskInput — title", () => {
  it("rejects an empty title", () => {
    expect(validateTaskInput(input("")).title).toBe("Başlık boş bırakılamaz.");
  });

  it("rejects a whitespace-only title", () => {
    expect(validateTaskInput(input("   \t\n ")).title).toBe("Başlık boş bırakılamaz.");
  });

  it("accepts a single-character title", () => {
    expect(hasErrors(validateTaskInput(input("a")))).toBe(false);
  });

  it(`accepts a title of exactly ${TITLE_MAX_LENGTH} characters`, () => {
    expect(hasErrors(validateTaskInput(input("a".repeat(TITLE_MAX_LENGTH))))).toBe(false);
  });

  it(`rejects a title of ${TITLE_MAX_LENGTH + 1} characters`, () => {
    expect(validateTaskInput(input("a".repeat(TITLE_MAX_LENGTH + 1))).title).toBe(
      `Başlık en fazla ${TITLE_MAX_LENGTH} karakter olabilir.`,
    );
  });

  it("measures length after trimming surrounding whitespace", () => {
    const padded = `  ${"a".repeat(TITLE_MAX_LENGTH)}  `;
    expect(hasErrors(validateTaskInput(input(padded)))).toBe(false);
  });

  it("accepts Turkish characters", () => {
    expect(hasErrors(validateTaskInput(input("Çağrı listesini güncelle")))).toBe(false);
  });
});

describe("normalizeTaskInput", () => {
  it("trims the title", () => {
    expect(normalizeTaskInput(input("  Rapor yaz  ")).title).toBe("Rapor yaz");
  });

  it("turns a whitespace-only description into null", () => {
    expect(normalizeTaskInput({ ...input("x"), description: "   " }).description).toBeNull();
  });
});
