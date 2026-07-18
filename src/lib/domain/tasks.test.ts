import { describe, it, expect } from "vitest";
import { dueStatus, validateTitle, sortTasks, formatDueShort, type Task } from "./tasks";

describe("dueStatus", () => {
  const today = new Date("2026-07-11T12:00:00Z");

  it("returns 'none' when there is no due date", () => {
    expect(dueStatus(null, today)).toBe("none");
  });
  it("returns 'today' when due today", () => {
    expect(dueStatus("2026-07-11", today)).toBe("today");
  });
  it("returns 'overdue' when due in the past", () => {
    expect(dueStatus("2026-07-10", today)).toBe("overdue");
  });
  it("returns 'upcoming' when due in the future", () => {
    expect(dueStatus("2026-07-12", today)).toBe("upcoming");
  });
});

describe("validateTitle", () => {
  it("rejects empty/whitespace titles", () => {
    expect(validateTitle("   ").ok).toBe(false);
  });
  it("accepts a non-empty title", () => {
    expect(validateTitle("Buy milk")).toEqual({ ok: true });
  });
});

describe("sortTasks", () => {
  const base = { id: "x", user_id: "u", list_id: null, status: "new", created_at: "" } as const;
  it("orders by priority high→low, then earlier due_date first", () => {
    const tasks: Task[] = [
      { ...base, id: "a", title: "a", priority: "low", due_date: null },
      { ...base, id: "b", title: "b", priority: "high", due_date: "2026-07-20" },
      { ...base, id: "c", title: "c", priority: "high", due_date: "2026-07-12" },
    ];
    expect(sortTasks(tasks).map((t) => t.id)).toEqual(["c", "b", "a"]);
  });
});

describe("formatDueShort", () => {
  it("formats an ISO date as DD/MM", () => {
    expect(formatDueShort("2026-07-18")).toBe("18/07");
  });
});
