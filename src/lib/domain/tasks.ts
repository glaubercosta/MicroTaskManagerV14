export type DueStatus = "none" | "overdue" | "today" | "upcoming";

export function dueStatus(dueDate: string | null, now: Date): DueStatus {
  if (!dueDate) return "none";
  const today = now.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
  if (dueDate === today) return "today";
  return dueDate < today ? "overdue" : "upcoming";
}

export type Priority = "low" | "medium" | "high";
export type Status = "new" | "working" | "done" | "canceled";

export interface Task {
  id: string;
  user_id: string;
  list_id: string | null;
  title: string;
  priority: Priority;
  due_date: string | null;
  status: Status;
  created_at: string;
}

export function validateTitle(title: string): { ok: boolean; error?: string } {
  if (title.trim().length === 0) return { ok: false, error: "Título obrigatório" };
  return { ok: true };
}

const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (RANK[a.priority] !== RANK[b.priority]) return RANK[a.priority] - RANK[b.priority];
    if (a.due_date && b.due_date) return a.due_date < b.due_date ? -1 : 1;
    if (a.due_date) return -1;
    if (b.due_date) return 1;
    return 0;
  });
}

export function formatDueShort(due: string): string {
  const [, month, day] = due.split("-");
  return `${day}/${month}`;
}
