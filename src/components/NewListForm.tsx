import { createList } from "@/app/actions/lists";

export function NewListForm() {
  return (
    <form action={createList} style={{ display: "flex", gap: 6 }}>
      <input
        name="name"
        placeholder="Nova lista"
        required
        style={{
          background: "var(--bg-block)",
          border: "1px solid var(--border)",
          color: "var(--text-2)",
          borderRadius: "var(--radius-sm)",
          padding: "6px 8px",
          fontSize: 13,
          width: 130,
        }}
      />
      <button
        type="submit"
        style={{
          background: "var(--accent)",
          color: "#fff",
          border: "none",
          borderRadius: "var(--radius-sm)",
          padding: "6px 12px",
          fontSize: 13,
          cursor: "pointer",
        }}
      >
        Criar
      </button>
    </form>
  );
}
