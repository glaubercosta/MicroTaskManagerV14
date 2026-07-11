import Link from "next/link";

export function TabBar({
  lists,
  activeId,
}: {
  lists: { id: string; name: string }[];
  activeId: string | null;
}) {
  return (
    <nav style={{ display: "flex", gap: 12, borderBottom: "1px solid #ddd", paddingBottom: 8 }}>
      <Link href="/" style={{ fontWeight: activeId === null ? "bold" : "normal" }}>Todas</Link>
      {lists.map((l) => (
        <Link key={l.id} href={`/?list=${l.id}`} style={{ fontWeight: activeId === l.id ? "bold" : "normal" }}>
          {l.name}
        </Link>
      ))}
    </nav>
  );
}
