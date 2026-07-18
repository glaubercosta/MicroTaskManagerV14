import { createTask } from "@/app/actions/tasks";
import styles from "./TaskForm.module.css";

export function TaskForm({ listId }: { listId: string | null }) {
  return (
    <form action={createTask} className={styles.form}>
      <input name="title" placeholder="Adicionar tarefa…" required className={styles.title} />
      {listId && <input type="hidden" name="list_id" value={listId} />}
      <span className={styles.extras}>
        <input type="date" name="due_date" aria-label="prazo" className={styles.control} />
        <select name="priority" defaultValue="medium" aria-label="prioridade" className={styles.control}>
          <option value="high">Alta</option>
          <option value="medium">Média</option>
          <option value="low">Baixa</option>
        </select>
        <button type="submit" className={styles.submit}>Adicionar</button>
      </span>
    </form>
  );
}
