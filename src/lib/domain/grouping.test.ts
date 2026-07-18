import { describe, it, expect } from "vitest";
import { partitionByCompletion } from "./grouping";
import type { Task } from "./tasks";

function t(id: string, status: Task["status"]): Task {
  return { id, user_id: "u", list_id: null, title: id, priority: "medium", due_date: null, status, created_at: "" };
}

describe("partitionByCompletion", () => {
  it("splits done/canceled into completed, everything else into open, preserving order", () => {
    const input = [t("a", "new"), t("b", "done"), t("c", "working"), t("d", "canceled")];
    const { open, completed } = partitionByCompletion(input);
    expect(open.map((x) => x.id)).toEqual(["a", "c"]);
    expect(completed.map((x) => x.id)).toEqual(["b", "d"]);
  });

  it("returns empty arrays for empty input", () => {
    expect(partitionByCompletion([])).toEqual({ open: [], completed: [] });
  });
});
