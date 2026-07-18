import Link from "next/link";
import styles from "./ListHeader.module.css";

export function ListHeader({
  name,
  openCount,
  hideDone,
  hideHref,
}: {
  name: string;
  openCount: number;
  hideDone: boolean;
  hideHref: string;
}) {
  const countLabel = `${openCount} ${openCount === 1 ? "aberta" : "abertas"}`;
  const toggleLabel = hideDone ? "Mostrar concluídas" : "Ocultar concluídas";
  return (
    <div className={styles.header}>
      <h1 className={styles.title}>{name}</h1>
      <span className={styles.count}>{countLabel}</span>
      <span className={styles.spacer} />
      <Link href={hideHref} className={styles.toggle} aria-label={toggleLabel}>
        <span className={`${styles.switch} ${hideDone ? styles.switchOn : ""}`}>
          <span className={styles.knob} />
        </span>
        {toggleLabel}
      </Link>
    </div>
  );
}
