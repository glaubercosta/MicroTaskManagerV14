"use client";
import { useTransition } from "react";
import { setTheme } from "@/app/actions/theme";
import type { Theme } from "@/lib/theme";

export function ThemeToggle({ theme }: { theme: Theme }) {
  const [pending, start] = useTransition();
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? "Mudar para tema claro" : "Mudar para tema escuro";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={() => start(() => setTheme(next))}
      style={{
        background: "transparent",
        border: "1px solid var(--border)",
        color: "var(--text-3)",
        borderRadius: "var(--radius-sm)",
        width: 30,
        height: 30,
        cursor: "pointer",
      }}
    >
      {theme === "dark" ? "☀" : "☽"}
    </button>
  );
}
