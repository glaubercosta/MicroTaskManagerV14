import { describe, it, expect } from "vitest";
import { dueStatus } from "./tasks";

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
