import type { Priority } from "@/lib/domain/tasks";
import styles from "./PriorityDot.module.css";

const LABEL: Record<Priority, string> = {
  high: "Prioridade alta",
  medium: "Prioridade média",
  low: "Prioridade baixa",
};

export function PriorityDot({ priority }: { priority: Priority }) {
  return (
    <span
      className={`${styles.dot} ${styles[priority]}`}
      role="img"
      aria-label={LABEL[priority]}
    />
  );
}
