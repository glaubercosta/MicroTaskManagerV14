import { createList } from "@/app/actions/lists";

export function NewListForm() {
  return (
    <form action={createList} style={{ display: "inline-flex", gap: 4 }}>
      <input name="name" placeholder="Nova lista" required style={{ width: 100 }} />
      <button type="submit">Criar</button>
    </form>
  );
}
