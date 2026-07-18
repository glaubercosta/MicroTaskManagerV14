export type Theme = "dark" | "light";

export const THEME_COOKIE = "mtm-theme";

export function resolveTheme(value: string | null | undefined): Theme {
  return value === "light" ? "light" : "dark";
}
