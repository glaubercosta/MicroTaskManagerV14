import { dueStatus, type Task, type Priority } from "@/lib/domain/tasks";
import { TaskActions } from "./TaskActions";

const PRIORITY_LABEL: Record<Priority, string> = { low: "Baixa", medium: "Média", high: "Alta" };
const DUE_LABEL: Record<string, string> = {
  overdue: "Atrasada", today: "Vence hoje", upcoming: "", none: "",
};

export function TaskItem({ task, today }: { task: Task; today: Date }) {
  const due = dueStatus(task.due_date, today);
  const dimmed = task.status === "done" || task.status === "canceled";
  return (
    <li style={{ opacity: dimmed ? 0.5 : 1, display: "flex", gap: 8, padding: "6px 0" }}>
      <span data-testid="priority-label">{PRIORITY_LABEL[task.priority]}</span>
      <span style={{ flex: 1 }}>{task.title}</span>
      {DUE_LABEL[due] && <small>{DUE_LABEL[due]}</small>}
      <TaskActions task={task} />
    </li>
  );
}
