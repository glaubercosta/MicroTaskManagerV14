import { setStatus, updatePriority, updateDue, updateTitle, deleteTask } from "@/app/actions/tasks";
import type { Task } from "@/lib/domain/tasks";

export function TaskActions({ task }: { task: Task }) {
  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      <form action={async (fd: FormData) => { "use server"; await setStatus(task.id, String(fd.get("status"))); }}>
        <select name="status" aria-label="status" defaultValue={task.status}>
          <option value="new">Nova</option>
          <option value="working">Trabalhando</option>
          <option value="done">Concluída</option>
          <option value="canceled">Cancelada</option>
        </select>
        <button type="submit">ok</button>
      </form>

      <form action={async (fd: FormData) => { "use server"; await updatePriority(task.id, String(fd.get("priority"))); }}>
        <select name="priority" aria-label="prioridade" defaultValue={task.priority}>
          <option value="high">Alta</option>
          <option value="medium">Média</option>
          <option value="low">Baixa</option>
        </select>
        <button type="submit">ok</button>
      </form>

      <form action={async (fd: FormData) => { "use server"; await updateDue(task.id, String(fd.get("due"))); }}>
        <input type="date" name="due" aria-label="prazo" defaultValue={task.due_date ?? ""} />
        <button type="submit">ok</button>
      </form>

      <form action={async (fd: FormData) => { "use server"; await updateTitle(task.id, String(fd.get("title"))); }}>
        <input name="title" aria-label="editar título" defaultValue={task.title} />
        <button type="submit">salvar</button>
      </form>

      <form action={async () => { "use server"; await deleteTask(task.id); }}>
        <button type="submit">apagar</button>
      </form>
    </span>
  );
}
