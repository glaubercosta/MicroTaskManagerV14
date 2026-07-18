import styles from "./EmptyState.module.css";

export function EmptyState({ hasLists }: { hasLists: boolean }) {
  return (
    <p className={styles.empty}>
      {hasLists
        ? "Nada por aqui. Adicione a primeira tarefa."
        : "Sem listas ainda. Crie sua primeira lista em “+ Nova lista”."}
    </p>
  );
}
