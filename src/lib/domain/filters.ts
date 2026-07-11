import type { Task } from "./tasks";

export function hideCompleted(tasks: Task[], hide: boolean): Task[] {
  if (!hide) return tasks;
  return tasks.filter((t) => t.status !== "done" && t.status !== "canceled");
}
