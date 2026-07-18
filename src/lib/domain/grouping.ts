import type { Task } from "./tasks";

export function partitionByCompletion(tasks: Task[]): { open: Task[]; completed: Task[] } {
  const open: Task[] = [];
  const completed: Task[] = [];
  for (const task of tasks) {
    if (task.status === "done" || task.status === "canceled") completed.push(task);
    else open.push(task);
  }
  return { open, completed };
}
