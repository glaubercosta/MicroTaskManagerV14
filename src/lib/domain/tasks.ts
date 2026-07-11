export type DueStatus = "none" | "overdue" | "today" | "upcoming";

export function dueStatus(dueDate: string | null, now: Date): DueStatus {
  if (!dueDate) return "none";
  const today = now.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
  if (dueDate === today) return "today";
  return dueDate < today ? "overdue" : "upcoming";
}
