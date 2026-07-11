import { createTask } from "@/app/actions/tasks";

export function TaskForm({ listId }: { listId: string | null }) {
  return (
    <form action={createTask} style={{ display: "flex", gap: 8, margin: "12px 0" }}>
      <input name="title" placeholder="+ Adicionar tarefa…" required style={{ flex: 1 }} />
      {listId && <input type="hidden" name="list_id" value={listId} />}
      <select name="priority" defaultValue="medium">
        <option value="high">Alta</option>
        <option value="medium">Média</option>
        <option value="low">Baixa</option>
      </select>
      <button type="submit">Adicionar</button>
    </form>
  );
}
