import Link from "next/link";
import { NewListForm } from "./NewListForm";
import styles from "./TabBar.module.css";

export function TabBar({
  lists,
  activeId,
}: {
  lists: { id: string; name: string }[];
  activeId: string | null;
}) {
  return (
    <nav className={styles.tabs}>
      <Link href="/" className={`${styles.tab} ${activeId === null ? styles.active : ""}`}>
        Todas
      </Link>
      {lists.map((l) => (
        <Link
          key={l.id}
          href={`/?list=${l.id}`}
          className={`${styles.tab} ${activeId === l.id ? styles.active : ""}`}
        >
          {l.name}
        </Link>
      ))}
      <details className={styles.new}>
        <summary className={styles.newSummary}>+ Nova lista</summary>
        <div className={styles.popover}>
          <NewListForm />
        </div>
      </details>
    </nav>
  );
}
