import type { Task } from "@/lib/domain/tasks";
import { PriorityDot } from "./PriorityDot";
import { DueBadge } from "./DueBadge";
import { TaskActions } from "./TaskActions";
import { setStatus } from "@/app/actions/tasks";
import styles from "./TaskItem.module.css";

export function TaskItem({ task, today }: { task: Task; today: Date }) {
  const done = task.status === "done" || task.status === "canceled";
  const toggle = async () => {
    "use server";
    await setStatus(task.id, done ? "new" : "done");
  };
  return (
    <li className={`${styles.block} ${done ? styles.dimmed : ""}`}>
      <form action={toggle}>
        <button
          type="submit"
          className={`${styles.checkbox} ${done ? styles.checked : ""}`}
          aria-label={done ? "Reabrir tarefa" : "Concluir tarefa"}
        />
      </form>
      <PriorityDot priority={task.priority} />
      <span className={`${styles.title} ${done ? styles.done : ""}`}>{task.title}</span>
      <DueBadge due={task.due_date} today={today} />
      <span className={styles.actions}>
        <TaskActions task={task} />
      </span>
    </li>
  );
}
