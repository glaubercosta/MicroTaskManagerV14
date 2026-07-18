import { dueStatus, formatDueShort } from "@/lib/domain/tasks";
import styles from "./DueBadge.module.css";

export function DueBadge({ due, today }: { due: string | null; today: Date }) {
  const status = dueStatus(due, today);
  if (status === "none" || due === null) return null;
  const text =
    status === "today" ? "Hoje" : status === "overdue" ? "Atrasada" : formatDueShort(due);
  return <small className={`${styles.badge} ${styles[status]}`}>{text}</small>;
}
