import type { ReactNode } from "react";
import type { Theme } from "@/lib/theme";
import { ThemeToggle } from "./ThemeToggle";
import { logout } from "@/app/actions/auth";
import styles from "./AppShell.module.css";

export function AppShell({ theme, children }: { theme: Theme; children: ReactNode }) {
  return (
    <>
      <header className={styles.top}>
        <span className={styles.brand}>
          <span className={styles.mark} aria-hidden="true" />
          MicroTaskManager
        </span>
        <span className={styles.spacer} />
        <span className={styles.account}>
          <ThemeToggle theme={theme} />
          <form action={logout}>
            <button type="submit" className={styles.logout}>Sair</button>
          </form>
        </span>
      </header>
      <main className={styles.column}>{children}</main>
    </>
  );
}
