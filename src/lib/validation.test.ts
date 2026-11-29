import { describe, expect, it } from "vitest";
import { TITLE_MAX_LENGTH } from "./task-utils";
import { parseCreateTaskBody, parseStatusFilter, parseUpdateTaskBody } from "./validation";

const TOO_LONG = `Başlık en fazla ${TITLE_MAX_LENGTH} karakter olabilir.`;
const NOT_STRING = "Başlık zorunludur ve metin olmalıdır.";
const EMPTY = "Başlık boş bırakılamaz.";

function create(title: unknown) {
  return parseCreateTaskBody({ title, priority: "medium" });
}

describe("parseStatusFilter", () => {
  it("defaults to 'all' when the parameter is missing", () => {
    expect(parseStatusFilter(null)).toEqual({ ok: true, value: "all" });
  });

  it.each(["all", "pending", "completed"] as const)("accepts '%s'", (status) => {
    expect(parseStatusFilter(status)).toEqual({ ok: true, value: status });
  });

  it.each(["", "done", "ALL", "Pending", " pending"])("rejects '%s'", (status) => {
    const result = parseStatusFilter(status);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe(
        "Geçersiz durum filtresi. Kullanılabilir değerler: all, pending, completed.",
      );
    }
  });
});

describe("parseCreateTaskBody — title", () => {
  it("accepts and trims a valid title", () => {
    const result = create("  Rapor yaz  ");
    expect(result).toEqual({
      ok: true,
      value: { title: "Rapor yaz", description: null, priority: "medium" },
    });
  });

  it("rejects a missing title", () => {
    expect(parseCreateTaskBody({ priority: "medium" })).toEqual({ ok: false, error: NOT_STRING });
  });

  it.each([null, 42, true, ["a"], { text: "a" }])("rejects a non-string title (%j)", (title) => {
    expect(create(title)).toEqual({ ok: false, error: NOT_STRING });
  });

  it.each(["", "   ", "\n\t"])("rejects an empty or whitespace title (%j)", (title) => {
    expect(create(title)).toEqual({ ok: false, error: EMPTY });
  });

  it("accepts boundary lengths 1 and max", () => {
    expect(create("a").ok).toBe(true);
    expect(create("a".repeat(TITLE_MAX_LENGTH)).ok).toBe(true);
  });

  it("rejects a title one character over the limit", () => {
    expect(create("a".repeat(TITLE_MAX_LENGTH + 1))).toEqual({ ok: false, error: TOO_LONG });
  });

  it("measures length after trimming", () => {
    expect(create(`   ${"a".repeat(TITLE_MAX_LENGTH)}   `).ok).toBe(true);
  });

  it("checks the title before other fields", () => {
    expect(parseCreateTaskBody({ title: "", priority: "invalid" })).toEqual({
      ok: false,
      error: EMPTY,
    });
  });
});

describe("parseUpdateTaskBody — title", () => {
  it("accepts and trims a title-only patch", () => {
    expect(parseUpdateTaskBody({ title: "  Yeni başlık " })).toEqual({
      ok: true,
      value: { title: "Yeni başlık" },
    });
  });

  it("does not require a title when other fields are sent", () => {
    expect(parseUpdateTaskBody({ completed: true })).toEqual({
      ok: true,
      value: { completed: true },
    });
  });

  it("rejects an explicit empty title", () => {
    expect(parseUpdateTaskBody({ title: "  ", completed: true })).toEqual({
      ok: false,
      error: EMPTY,
    });
  });

  it("rejects an explicit null title", () => {
    expect(parseUpdateTaskBody({ title: null })).toEqual({ ok: false, error: NOT_STRING });
  });

  it("rejects a title over the limit", () => {
    expect(parseUpdateTaskBody({ title: "a".repeat(TITLE_MAX_LENGTH + 1) })).toEqual({
      ok: false,
      error: TOO_LONG,
    });
  });

  it("ignores fields outside the allow-list", () => {
    expect(parseUpdateTaskBody({ title: "Başlık", user_id: "x", id: "y" })).toEqual({
      ok: true,
      value: { title: "Başlık" },
    });
  });
});
