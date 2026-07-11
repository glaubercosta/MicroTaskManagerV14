import { describe, it, expect } from "vitest";
import { hideCompleted } from "./filters";
import type { Task } from "./tasks";

const t = (id: string, status: Task["status"]): Task => ({
  id, user_id: "u", list_id: null, title: id, priority: "medium",
  due_date: null, status, created_at: "",
});

describe("hideCompleted", () => {
  it("removes done and canceled tasks when enabled", () => {
    const tasks = [t("a", "new"), t("b", "done"), t("c", "canceled"), t("d", "working")];
    expect(hideCompleted(tasks, true).map((x) => x.id)).toEqual(["a", "d"]);
  });
  it("keeps everything when disabled", () => {
    const tasks = [t("a", "new"), t("b", "done")];
    expect(hideCompleted(tasks, false)).toHaveLength(2);
  });
});
