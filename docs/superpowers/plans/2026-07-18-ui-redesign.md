# UI Redesign (shell + workspace) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give MicroTaskManager its first real visual identity — a Notion-like, dark-by-default (light optional) single-column desktop workspace — replacing the Next.js starter skeleton.

**Architecture:** CSS custom-property design tokens in `globals.css` (dark base + `[data-theme="light"]` mirror). A theme is chosen explicitly via a toggle that persists to a cookie, read server-side in the page so there is no flash. The page composes small, focused server components (`AppShell`, `TabBar`, `ListHeader`, `TaskForm`, `TaskItem`, `EmptyState`); presentation lives in per-component CSS Modules; pure logic (theme resolution, task partitioning, date formatting) lives in tested `src/lib` helpers.

**Tech Stack:** Next.js 16 (App Router, async server components, `next/font` Geist), React 19, Supabase SSR, Vitest + Testing Library + jsdom, CSS Modules.

**Spec:** `docs/superpowers/specs/2026-07-18-ui-redesign-design.md`

---

## Deviations from spec (intentional, scope-tight)

- The spec's `Switch` component is **not** a standalone component. The "Ocultar concluídas" control is a navigation link (`?hide=1`) styled to look like a switch inside `ListHeader`. A reusable Switch adds no value here (there is exactly one such control and it is link-driven). This keeps the surface small.
- "+ Nova lista" is a pure-HTML `<details>` popover wrapping the existing `NewListForm` (no client-side state), matching the server-component style of the app.

## File structure

**Create:**
- `src/lib/theme.ts` — `Theme` type, `THEME_COOKIE`, `resolveTheme()`.
- `src/app/actions/theme.ts` — `setTheme()` server action (writes cookie).
- `src/app/actions/auth.ts` — `logout()` server action.
- `src/components/ThemeToggle.tsx` — client button toggling theme.
- `src/components/AppShell.tsx` + `.module.css` — top bar (brand + account cluster) and centered column.
- `src/components/ListHeader.tsx` + `.module.css` — list title, open count, hide-completed switch-link.
- `src/components/PriorityDot.tsx` + `.module.css` — priority indicator dot with aria-label.
- `src/components/DueBadge.tsx` + `.module.css` — due-date badge.
- `src/components/EmptyState.tsx` + `.module.css` — empty-list / no-lists message.
- `src/lib/domain/grouping.ts` — `partitionByCompletion()`.
- CSS Modules for refactored components: `TabBar.module.css`, `TaskForm.module.css`, `TaskItem.module.css`.

**Modify:**
- `src/app/globals.css` — design tokens + base styles.
- `src/app/layout.tsx` — async; read theme cookie; `lang="pt-BR"` + `data-theme` on `<html>`.
- `src/app/page.tsx` — compose the new workspace.
- `src/app/login/page.tsx` + new `src/app/login/login.module.css` — coherent login.
- `src/components/TabBar.tsx` — pill tabs + "+ Nova lista" popover.
- `src/components/TaskForm.tsx` — inline quick-add styling.
- `src/components/TaskItem.tsx` — block layout using PriorityDot/DueBadge + hover-revealed actions.
- `src/lib/domain/tasks.ts` — add `formatDueShort()`.

**Modify tests:**
- `src/components/TaskItem.test.tsx` — assert new dot aria-label instead of the removed text badge.
- `src/components/TabBar.test.tsx` — assert the "+ Nova lista" affordance.

**Delete:**
- Unused leftover rules in `src/app/page.module.css` (file is replaced/emptied; page uses AppShell + modules).

## Conventions for this plan

- Run all tests with: `npm test` (alias for `vitest run --passWithNoTests`). Run a single file with `npx vitest run <path>`.
- Type-check/build sanity with: `npm run build`.
- Commit after each task. Use the commit message shown in the task's final step.
- CSS values come from the tokens defined in Task 3. Never hardcode a color that a token already covers.

---

## Task 1: Theme resolver helper

**Files:**
- Create: `src/lib/theme.ts`
- Test: `src/lib/theme.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/theme.test.ts
import { describe, it, expect } from "vitest";
import { resolveTheme, THEME_COOKIE } from "./theme";

describe("resolveTheme", () => {
  it("returns 'light' only for the exact value 'light'", () => {
    expect(resolveTheme("light")).toBe("light");
  });
  it("defaults to 'dark' for undefined, null, empty, or garbage", () => {
    expect(resolveTheme(undefined)).toBe("dark");
    expect(resolveTheme(null)).toBe("dark");
    expect(resolveTheme("")).toBe("dark");
    expect(resolveTheme("purple")).toBe("dark");
    expect(resolveTheme("dark")).toBe("dark");
  });
  it("exposes a stable cookie name", () => {
    expect(THEME_COOKIE).toBe("mtm-theme");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/theme.test.ts`
Expected: FAIL — cannot find module `./theme`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/lib/theme.ts
export type Theme = "dark" | "light";

export const THEME_COOKIE = "mtm-theme";

export function resolveTheme(value: string | null | undefined): Theme {
  return value === "light" ? "light" : "dark";
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/theme.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/theme.ts src/lib/theme.test.ts
git commit -m "feat: add theme resolver helper (dark default)"
```

---

## Task 2: setTheme server action

**Files:**
- Create: `src/app/actions/theme.ts`
- Test: `src/app/actions/theme.test.ts`

- [ ] **Step 1: Write the failing test**

We mock `next/headers` and `next/cache` so the action can run outside a request.

```ts
// src/app/actions/theme.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";

const set = vi.fn();
vi.mock("next/headers", () => ({
  cookies: async () => ({ set }),
}));
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

import { setTheme } from "./theme";

beforeEach(() => {
  set.mockClear();
  revalidatePath.mockClear();
});

describe("setTheme", () => {
  it("writes the normalized theme to the cookie and revalidates", async () => {
    await setTheme("light");
    expect(set).toHaveBeenCalledWith(
      "mtm-theme",
      "light",
      expect.objectContaining({ path: "/" }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("normalizes unknown values to 'dark'", async () => {
    // @ts-expect-error deliberately passing a bad value
    await setTheme("banana");
    expect(set).toHaveBeenCalledWith("mtm-theme", "dark", expect.anything());
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/app/actions/theme.test.ts`
Expected: FAIL — cannot find module `./theme`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/app/actions/theme.ts
"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { THEME_COOKIE, resolveTheme, type Theme } from "@/lib/theme";

export async function setTheme(next: Theme) {
  const store = await cookies();
  store.set(THEME_COOKIE, resolveTheme(next), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  revalidatePath("/");
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/app/actions/theme.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/app/actions/theme.ts src/app/actions/theme.test.ts
git commit -m "feat: add setTheme server action persisting theme cookie"
```

---

## Task 3: Design tokens + global base styles + theme wiring on `<html>`

**Files:**
- Modify: `src/app/globals.css` (full replacement)
- Modify: `src/app/layout.tsx` (make it async; read the theme cookie; set `lang="pt-BR"` and `data-theme` on `<html>`)

> **Why `<html>`:** the light-theme tokens live under `:root[data-theme="light"]`, and `:root` is the `<html>` element. `layout.tsx` is the only place that renders `<html>`, so the attribute must be set here. `page.tsx` (Task 16) also reads the cookie to pass the current theme into `AppShell` for the toggle label — a second, negligible cookie read.

- [ ] **Step 1: Replace `src/app/globals.css` entirely**

```css
/* src/app/globals.css */

/* Dark is the default theme (base :root). Light mirrors the same token names. */
:root {
  color-scheme: dark;

  /* surfaces */
  --bg-page: #141414;
  --bg-surface: #191919;
  --bg-block: #1d1d1d;
  --bg-block-hov: #222222;
  --border: #2a2a2a;
  --divider: #232323;

  /* text */
  --text-1: #f2f2f2;
  --text-2: #e8e8e8;
  --text-3: #8a8a8a;
  --text-4: #6f6f6f;

  /* accent + semantic */
  --accent: #8b7cf6;
  --accent-weak: #3a3550;
  --due-today: #e0a24a;
  --due-overdue: #c96565;

  /* priority */
  --prio-high: #c96565;
  --prio-med: #9a9a9a;
  --prio-low: #3d3d3d;

  /* controls */
  --cb-border: #4a4a4a;
  --cb-done: #5b5b5b;

  /* shape */
  --radius-sm: 5px;
  --radius: 9px;
  --radius-lg: 12px;
  --radius-pill: 999px;

  /* spacing base */
  --space: 4px;
}

:root[data-theme="light"] {
  color-scheme: light;

  --bg-page: #ffffff;
  --bg-surface: #f7f7f5;
  --bg-block: #ffffff;
  --bg-block-hov: #f2f2f0;
  --border: #e6e6e2;
  --divider: #eeeeec;

  --text-1: #1f1f1f;
  --text-2: #37352f;
  --text-3: #6b6b6b;
  --text-4: #9a9a97;

  --accent: #6d55e0;
  --accent-weak: #ece8fb;
  --due-today: #b8791f;
  --due-overdue: #c0392b;

  --prio-high: #c0392b;
  --prio-med: #8a8a8a;
  --prio-low: #cfcfcf;

  --cb-border: #c8c8c4;
  --cb-done: #37352f;
}

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

html,
body {
  max-width: 100vw;
  min-height: 100%;
}

html {
  height: 100%;
}

body {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  color: var(--text-2);
  background: var(--bg-page);
  font-family: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

a {
  color: inherit;
  text-decoration: none;
}

/* visible focus ring on every interactive element */
:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--radius-sm);
}

@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
    animation: none !important;
  }
}
```

- [ ] **Step 2: Make `layout.tsx` async and set `lang` + `data-theme` on `<html>`**

Replace the whole `RootLayout` function (keep the imports for the fonts and `metadata` as they are) and add the two new imports at the top:

```tsx
// add near the other imports at the top of src/app/layout.tsx
import { cookies } from "next/headers";
import { THEME_COOKIE, resolveTheme } from "@/lib/theme";
```

```tsx
// replace the existing RootLayout with this async version
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const theme = resolveTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html
      lang="pt-BR"
      data-theme={theme}
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 3: Verify the build compiles**

Run: `npm run build`
Expected: build succeeds (no CSS/TS errors). Existing tests untouched.

- [ ] **Step 4: Manual theme sanity check**

Run: `npm run dev`, open the app. In DevTools → Application → Cookies, add `mtm-theme=light` and reload: `<html>` should get `data-theme="light"` and the page background should turn white. Set it to `dark` (or delete it) → dark again. This proves the tokens, the `[data-theme]` wiring on `<html>`, and the cookie read in `layout.tsx`. (The toggle UI that writes this cookie arrives in Tasks 4–6/16.)

- [ ] **Step 5: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx
git commit -m "feat: add dark/light design tokens and base styles; set lang=pt-BR"
```

---

## Task 4: ThemeToggle component

**Files:**
- Create: `src/components/ThemeToggle.tsx`
- Test: `src/components/ThemeToggle.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/ThemeToggle.test.tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";

const setTheme = vi.fn();
vi.mock("@/app/actions/theme", () => ({ setTheme: (t: string) => setTheme(t) }));

import { ThemeToggle } from "./ThemeToggle";

beforeEach(() => setTheme.mockClear());

describe("ThemeToggle", () => {
  it("labels the action with the theme it will switch TO", () => {
    render(<ThemeToggle theme="dark" />);
    expect(screen.getByRole("button", { name: /tema claro/i })).toBeInTheDocument();
  });

  it("switches to the opposite theme on click", async () => {
    render(<ThemeToggle theme="dark" />);
    await userEvent.click(screen.getByRole("button"));
    expect(setTheme).toHaveBeenCalledWith("light");
  });
});
```

- [ ] **Step 2: Install the user-event helper if missing, then run the test**

Run: `npm ls @testing-library/user-event || npm install -D @testing-library/user-event`
Then: `npx vitest run src/components/ThemeToggle.test.tsx`
Expected: FAIL — cannot find module `./ThemeToggle`.

- [ ] **Step 3: Write minimal implementation**

```tsx
// src/components/ThemeToggle.tsx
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/ThemeToggle.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/ThemeToggle.tsx src/components/ThemeToggle.test.tsx package.json package-lock.json
git commit -m "feat: add ThemeToggle client component"
```

---

## Task 5: logout server action

**Files:**
- Create: `src/app/actions/auth.ts`

- [ ] **Step 1: Write the implementation** (thin wrapper over Supabase + redirect; no unit test — mirrors existing `login` action which is also untested)

```ts
// src/app/actions/auth.ts
"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
```

- [ ] **Step 2: Verify it type-checks**

Run: `npm run build`
Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/app/actions/auth.ts
git commit -m "feat: add logout server action"
```

---

## Task 6: AppShell (top bar + centered column)

**Files:**
- Create: `src/components/AppShell.tsx`
- Create: `src/components/AppShell.module.css`
- Test: `src/components/AppShell.test.tsx`

`AppShell` is a plain (non-async) component; the page passes the resolved `theme` in. This keeps it trivially testable.

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/AppShell.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/app/actions/theme", () => ({ setTheme: vi.fn() }));
vi.mock("@/app/actions/auth", () => ({ logout: vi.fn() }));

import { AppShell } from "./AppShell";

describe("AppShell", () => {
  it("renders the brand, the theme toggle, a logout control, and its children", () => {
    render(
      <AppShell theme="dark">
        <p>conteúdo</p>
      </AppShell>,
    );
    expect(screen.getByText("MicroTaskManager")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tema/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sair/i })).toBeInTheDocument();
    expect(screen.getByText("conteúdo")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/AppShell.test.tsx`
Expected: FAIL — cannot find module `./AppShell`.

- [ ] **Step 3: Write the CSS Module**

```css
/* src/components/AppShell.module.css */
.top {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--divider);
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
  letter-spacing: -0.01em;
}
.mark {
  width: 16px;
  height: 16px;
  border-radius: var(--radius-sm);
  background: var(--accent);
}
.spacer { flex: 1; }
.account { display: inline-flex; align-items: center; gap: 8px; }
.logout {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-3);
  border-radius: var(--radius-sm);
  height: 30px;
  padding: 0 10px;
  font-size: 13px;
  cursor: pointer;
}
.column {
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: 30px 24px 40px;
}
```

- [ ] **Step 4: Write the component**

```tsx
// src/components/AppShell.tsx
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
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/components/AppShell.test.tsx`
Expected: PASS (1 test).

- [ ] **Step 6: Commit**

```bash
git add src/components/AppShell.tsx src/components/AppShell.module.css src/components/AppShell.test.tsx
git commit -m "feat: add AppShell top bar and centered column"
```

---

## Task 7: partitionByCompletion domain helper

**Files:**
- Create: `src/lib/domain/grouping.ts`
- Test: `src/lib/domain/grouping.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/domain/grouping.test.ts
import { describe, it, expect } from "vitest";
import { partitionByCompletion } from "./grouping";
import type { Task } from "./tasks";

function t(id: string, status: Task["status"]): Task {
  return { id, user_id: "u", list_id: null, title: id, priority: "medium", due_date: null, status, created_at: "" };
}

describe("partitionByCompletion", () => {
  it("splits done/canceled into completed, everything else into open, preserving order", () => {
    const input = [t("a", "new"), t("b", "done"), t("c", "working"), t("d", "canceled")];
    const { open, completed } = partitionByCompletion(input);
    expect(open.map((x) => x.id)).toEqual(["a", "c"]);
    expect(completed.map((x) => x.id)).toEqual(["b", "d"]);
  });

  it("returns empty arrays for empty input", () => {
    expect(partitionByCompletion([])).toEqual({ open: [], completed: [] });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/domain/grouping.test.ts`
Expected: FAIL — cannot find module `./grouping`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/lib/domain/grouping.ts
import type { Task } from "./tasks";

export function partitionByCompletion(tasks: Task[]): { open: Task[]; completed: Task[] } {
  const open: Task[] = [];
  const completed: Task[] = [];
  for (const task of tasks) {
    if (task.status === "done" || task.status === "canceled") completed.push(task);
    else open.push(task);
  }
  return { open, completed };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/domain/grouping.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/grouping.ts src/lib/domain/grouping.test.ts
git commit -m "feat: add partitionByCompletion task grouping helper"
```

---

## Task 8: formatDueShort helper

**Files:**
- Modify: `src/lib/domain/tasks.ts` (append function at end of file)
- Test: `src/lib/domain/tasks.test.ts` (append a describe block; do not remove existing tests)

- [ ] **Step 1: Add the failing test** (append to `src/lib/domain/tasks.test.ts`)

```ts
import { formatDueShort } from "./tasks";

describe("formatDueShort", () => {
  it("formats an ISO date as DD/MM", () => {
    expect(formatDueShort("2026-07-18")).toBe("18/07");
  });
});
```

(Keep the existing imports; if `describe/it/expect` are already imported at the top of the file, do not re-import them — only add the `formatDueShort` import and the new `describe` block.)

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/domain/tasks.test.ts`
Expected: FAIL — `formatDueShort` is not exported.

- [ ] **Step 3: Append the implementation to `src/lib/domain/tasks.ts`**

```ts
export function formatDueShort(due: string): string {
  const [, month, day] = due.split("-");
  return `${day}/${month}`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/domain/tasks.test.ts`
Expected: PASS (all existing tests + the new one).

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/tasks.ts src/lib/domain/tasks.test.ts
git commit -m "feat: add formatDueShort date helper"
```

---

## Task 9: PriorityDot component

**Files:**
- Create: `src/components/PriorityDot.tsx`
- Create: `src/components/PriorityDot.module.css`
- Test: `src/components/PriorityDot.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/PriorityDot.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PriorityDot } from "./PriorityDot";

describe("PriorityDot", () => {
  it("exposes the priority as an accessible label (not color-only)", () => {
    render(<PriorityDot priority="high" />);
    expect(screen.getByLabelText("Prioridade alta")).toBeInTheDocument();
  });
  it("labels medium and low too", () => {
    const { rerender } = render(<PriorityDot priority="medium" />);
    expect(screen.getByLabelText("Prioridade média")).toBeInTheDocument();
    rerender(<PriorityDot priority="low" />);
    expect(screen.getByLabelText("Prioridade baixa")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/PriorityDot.test.tsx`
Expected: FAIL — cannot find module `./PriorityDot`.

- [ ] **Step 3: Write the CSS Module**

```css
/* src/components/PriorityDot.module.css */
.dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
}
.high { background: var(--prio-high); }
.medium { background: var(--prio-med); }
.low { background: var(--prio-low); }
```

- [ ] **Step 4: Write the component**

```tsx
// src/components/PriorityDot.tsx
import type { Priority } from "@/lib/domain/tasks";
import styles from "./PriorityDot.module.css";

const LABEL: Record<Priority, string> = {
  high: "Prioridade alta",
  medium: "Prioridade média",
  low: "Prioridade baixa",
};

export function PriorityDot({ priority }: { priority: Priority }) {
  return (
    <span
      className={`${styles.dot} ${styles[priority]}`}
      role="img"
      aria-label={LABEL[priority]}
    />
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/components/PriorityDot.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
git add src/components/PriorityDot.tsx src/components/PriorityDot.module.css src/components/PriorityDot.test.tsx
git commit -m "feat: add PriorityDot component with accessible label"
```

---

## Task 10: DueBadge component

**Files:**
- Create: `src/components/DueBadge.tsx`
- Create: `src/components/DueBadge.module.css`
- Test: `src/components/DueBadge.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/DueBadge.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DueBadge } from "./DueBadge";

const today = new Date("2026-07-18T12:00:00Z");

describe("DueBadge", () => {
  it("shows 'Hoje' for a task due today", () => {
    render(<DueBadge due="2026-07-18" today={today} />);
    expect(screen.getByText("Hoje")).toBeInTheDocument();
  });
  it("shows 'Atrasada' for an overdue task", () => {
    render(<DueBadge due="2026-07-01" today={today} />);
    expect(screen.getByText("Atrasada")).toBeInTheDocument();
  });
  it("shows a short date for an upcoming task", () => {
    render(<DueBadge due="2026-08-02" today={today} />);
    expect(screen.getByText("02/08")).toBeInTheDocument();
  });
  it("renders nothing when there is no due date", () => {
    const { container } = render(<DueBadge due={null} today={today} />);
    expect(container).toBeEmptyDOMElement();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/DueBadge.test.tsx`
Expected: FAIL — cannot find module `./DueBadge`.

- [ ] **Step 3: Write the CSS Module**

```css
/* src/components/DueBadge.module.css */
.badge {
  font-size: 12px;
  color: var(--text-3);
  white-space: nowrap;
}
.today { color: var(--due-today); }
.overdue { color: var(--due-overdue); }
.upcoming { color: var(--text-3); }
```

- [ ] **Step 4: Write the component**

```tsx
// src/components/DueBadge.tsx
import { dueStatus, formatDueShort } from "@/lib/domain/tasks";
import styles from "./DueBadge.module.css";

export function DueBadge({ due, today }: { due: string | null; today: Date }) {
  const status = dueStatus(due, today);
  if (status === "none" || due === null) return null;
  const text =
    status === "today" ? "Hoje" : status === "overdue" ? "Atrasada" : formatDueShort(due);
  return <small className={`${styles.badge} ${styles[status]}`}>{text}</small>;
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/components/DueBadge.test.tsx`
Expected: PASS (4 tests).

- [ ] **Step 6: Commit**

```bash
git add src/components/DueBadge.tsx src/components/DueBadge.module.css src/components/DueBadge.test.tsx
git commit -m "feat: add DueBadge component"
```

---

## Task 11: TaskItem as a block (dot + due + hover actions)

**Files:**
- Modify: `src/components/TaskItem.tsx` (full replacement)
- Create: `src/components/TaskItem.module.css`
- Modify: `src/components/TaskItem.test.tsx` (full replacement — the old text badge is gone)

- [ ] **Step 1: Replace `src/components/TaskItem.test.tsx`**

```tsx
// src/components/TaskItem.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TaskItem } from "./TaskItem";
import type { Task } from "@/lib/domain/tasks";

const task: Task = {
  id: "1", user_id: "u", list_id: null, title: "Pagar boleto",
  priority: "high", due_date: "2026-07-11", status: "new", created_at: "",
};

const today = new Date("2026-07-11T12:00:00Z");

describe("TaskItem", () => {
  it("renders the title", () => {
    render(<TaskItem task={task} today={today} />);
    expect(screen.getByText("Pagar boleto")).toBeInTheDocument();
  });
  it("shows priority via an accessible label (dot, not text)", () => {
    render(<TaskItem task={task} today={today} />);
    expect(screen.getByLabelText("Prioridade alta")).toBeInTheDocument();
  });
  it("marks a task due today", () => {
    render(<TaskItem task={task} today={today} />);
    expect(screen.getByText(/hoje/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/TaskItem.test.tsx`
Expected: FAIL — `getByLabelText("Prioridade alta")` not found (current TaskItem still renders a text badge).

- [ ] **Step 3: Write the CSS Module**

```css
/* src/components/TaskItem.module.css */
.block {
  display: flex;
  align-items: center;
  gap: 12px;
  background: var(--bg-block);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 12px 14px;
  margin-bottom: 9px;
  list-style: none;
}
.block:hover { background: var(--bg-block-hov); }
.dimmed { opacity: 0.55; }
.title { flex: 1; font-size: 14px; color: var(--text-2); }
.done { color: var(--text-4); text-decoration: line-through; }
.checkbox {
  width: 16px;
  height: 16px;
  border-radius: var(--radius-sm);
  border: 1.5px solid var(--cb-border);
  background: transparent;
  flex: none;
  cursor: pointer;
}
.checkbox.checked { background: var(--cb-done); border-color: var(--cb-done); }
.actions {
  opacity: 0;
  transition: opacity 0.12s ease;
}
.block:hover .actions,
.block:focus-within .actions {
  opacity: 1;
}
```

- [ ] **Step 4: Replace `src/components/TaskItem.tsx`**

```tsx
// src/components/TaskItem.tsx
import type { Task } from "@/lib/domain/tasks";
import { PriorityDot } from "./PriorityDot";
import { DueBadge } from "./DueBadge";
import { TaskActions } from "./TaskActions";
import { setStatus } from "@/app/actions/tasks";
import styles from "./TaskItem.module.css";

export function TaskItem({ task, today }: { task: Task; today: Date }) {
  const done = task.status === "done" || task.status === "canceled";
  const toggle = async () => {
    "use server";
    await setStatus(task.id, done ? "new" : "done");
  };
  return (
    <li className={`${styles.block} ${done ? styles.dimmed : ""}`}>
      <form action={toggle}>
        <button
          type="submit"
          className={`${styles.checkbox} ${done ? styles.checked : ""}`}
          aria-label={done ? "Reabrir tarefa" : "Concluir tarefa"}
        />
      </form>
      <PriorityDot priority={task.priority} />
      <span className={`${styles.title} ${done ? styles.done : ""}`}>{task.title}</span>
      <DueBadge due={task.due_date} today={today} />
      <span className={styles.actions}>
        <TaskActions task={task} />
      </span>
    </li>
  );
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/components/TaskItem.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 6: Commit**

```bash
git add src/components/TaskItem.tsx src/components/TaskItem.module.css src/components/TaskItem.test.tsx
git commit -m "feat: redesign TaskItem as a block with dot, due badge, and hover actions"
```

---

## Task 12: TabBar as pill tabs + "+ Nova lista" popover

**Files:**
- Modify: `src/components/TabBar.tsx` (full replacement)
- Create: `src/components/TabBar.module.css`
- Modify: `src/components/TabBar.test.tsx` (add an assertion; keep existing ones)
- Modify: `src/components/NewListForm.tsx` (restyle only; keep placeholder "Nova lista" and button "Criar" so its test stays green)

- [ ] **Step 1: Extend `src/components/TabBar.test.tsx`**

Replace the file with:

```tsx
// src/components/TabBar.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TabBar } from "./TabBar";

describe("TabBar", () => {
  it("renders 'Todas' plus each list name", () => {
    render(<TabBar lists={[{ id: "1", name: "Trabalho" }]} activeId={null} />);
    expect(screen.getByText("Todas")).toBeInTheDocument();
    expect(screen.getByText("Trabalho")).toBeInTheDocument();
  });
  it("offers a '+ Nova lista' affordance", () => {
    render(<TabBar lists={[]} activeId={null} />);
    expect(screen.getByText("+ Nova lista")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/TabBar.test.tsx`
Expected: FAIL — "+ Nova lista" not found.

- [ ] **Step 3: Write the CSS Module**

```css
/* src/components/TabBar.module.css */
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 26px;
}
.tab {
  font-size: 13px;
  padding: 6px 13px;
  border-radius: var(--radius-pill);
  color: var(--text-3);
  border: 1px solid transparent;
}
.active {
  background: var(--bg-surface);
  color: var(--text-1);
  border-color: var(--border);
}
.new { position: relative; }
.newSummary {
  list-style: none;
  cursor: pointer;
  font-size: 13px;
  padding: 6px 13px;
  border-radius: var(--radius-pill);
  color: var(--text-4);
}
.newSummary::-webkit-details-marker { display: none; }
.popover {
  position: absolute;
  top: 110%;
  left: 0;
  z-index: 10;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 10px;
}
```

- [ ] **Step 4: Replace `src/components/TabBar.tsx`**

```tsx
// src/components/TabBar.tsx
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
```

- [ ] **Step 5: Restyle `src/components/NewListForm.tsx`** (keep names/labels)

```tsx
// src/components/NewListForm.tsx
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
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run src/components/TabBar.test.tsx src/components/NewListForm.test.tsx`
Expected: PASS (TabBar 2 tests, NewListForm 1 test).

- [ ] **Step 7: Commit**

```bash
git add src/components/TabBar.tsx src/components/TabBar.module.css src/components/TabBar.test.tsx src/components/NewListForm.tsx
git commit -m "feat: pill-style list tabs with + Nova lista popover"
```

---

## Task 13: ListHeader (title + open count + hide-completed switch)

**Files:**
- Create: `src/components/ListHeader.tsx`
- Create: `src/components/ListHeader.module.css`
- Test: `src/components/ListHeader.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/ListHeader.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ListHeader } from "./ListHeader";

describe("ListHeader", () => {
  it("shows the list name and open count", () => {
    render(<ListHeader name="Trabalho" openCount={3} hideDone={false} hideHref="/?hide=1" />);
    expect(screen.getByRole("heading", { name: "Trabalho" })).toBeInTheDocument();
    expect(screen.getByText("3 abertas")).toBeInTheDocument();
  });
  it("uses singular for a single open task", () => {
    render(<ListHeader name="Trabalho" openCount={1} hideDone={false} hideHref="/?hide=1" />);
    expect(screen.getByText("1 aberta")).toBeInTheDocument();
  });
  it("links to the hide/show toggle and reflects state in its label", () => {
    render(<ListHeader name="Trabalho" openCount={2} hideDone={true} hideHref="/" />);
    const link = screen.getByRole("link", { name: /mostrar concluídas/i });
    expect(link).toHaveAttribute("href", "/");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/ListHeader.test.tsx`
Expected: FAIL — cannot find module `./ListHeader`.

- [ ] **Step 3: Write the CSS Module**

```css
/* src/components/ListHeader.module.css */
.header {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 16px;
}
.title {
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-1);
}
.count { font-size: 13px; color: var(--text-3); }
.spacer { flex: 1; }
.toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--text-3);
}
.switch {
  width: 30px;
  height: 17px;
  border-radius: var(--radius-pill);
  background: var(--bg-block-hov);
  border: 1px solid var(--border);
  position: relative;
}
.switchOn { background: var(--accent-weak); border-color: var(--accent); }
.knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--text-3);
}
.switchOn .knob { left: 14px; background: var(--accent); }
```

- [ ] **Step 4: Write the component**

```tsx
// src/components/ListHeader.tsx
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
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/components/ListHeader.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 6: Commit**

```bash
git add src/components/ListHeader.tsx src/components/ListHeader.module.css src/components/ListHeader.test.tsx
git commit -m "feat: add ListHeader with open count and hide-completed switch"
```

---

## Task 14: Quick-add TaskForm styling

**Files:**
- Modify: `src/components/TaskForm.tsx` (full replacement)
- Create: `src/components/TaskForm.module.css`

The form keeps the same server action and field names. Priority/date controls are hidden until the row is focused (`:focus-within`), keeping the resting state calm.

- [ ] **Step 1: Write the CSS Module**

```css
/* src/components/TaskForm.module.css */
.form {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px dashed var(--border);
  border-radius: var(--radius);
  padding: 10px 14px;
  margin-bottom: 16px;
}
.form:focus-within { border-style: solid; border-color: var(--accent); }
.title {
  flex: 1;
  background: transparent;
  border: none;
  color: var(--text-2);
  font-size: 14px;
}
.title::placeholder { color: var(--text-4); }
.title:focus { outline: none; }
.extras {
  display: none;
  gap: 8px;
  align-items: center;
}
.form:focus-within .extras { display: inline-flex; }
.control {
  background: var(--bg-block);
  border: 1px solid var(--border);
  color: var(--text-3);
  border-radius: var(--radius-sm);
  font-size: 12px;
  padding: 4px 6px;
}
.submit {
  background: var(--accent);
  color: #fff;
  border: none;
  border-radius: var(--radius-sm);
  padding: 6px 12px;
  font-size: 13px;
  cursor: pointer;
}
```

- [ ] **Step 2: Replace `src/components/TaskForm.tsx`**

```tsx
// src/components/TaskForm.tsx
import { createTask } from "@/app/actions/tasks";
import styles from "./TaskForm.module.css";

export function TaskForm({ listId }: { listId: string | null }) {
  return (
    <form action={createTask} className={styles.form}>
      <input name="title" placeholder="Adicionar tarefa…" required className={styles.title} />
      {listId && <input type="hidden" name="list_id" value={listId} />}
      <span className={styles.extras}>
        <input type="date" name="due_date" aria-label="prazo" className={styles.control} />
        <select name="priority" defaultValue="medium" aria-label="prioridade" className={styles.control}>
          <option value="high">Alta</option>
          <option value="medium">Média</option>
          <option value="low">Baixa</option>
        </select>
        <button type="submit" className={styles.submit}>Adicionar</button>
      </span>
    </form>
  );
}
```

- [ ] **Step 3: Verify the build compiles**

Run: `npm run build`
Expected: build succeeds.

- [ ] **Step 4: Commit**

```bash
git add src/components/TaskForm.tsx src/components/TaskForm.module.css
git commit -m "feat: restyle TaskForm as an inline quick-add"
```

---

## Task 15: EmptyState component

**Files:**
- Create: `src/components/EmptyState.tsx`
- Create: `src/components/EmptyState.module.css`
- Test: `src/components/EmptyState.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/EmptyState.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("prompts to add the first task when lists exist", () => {
    render(<EmptyState hasLists={true} />);
    expect(screen.getByText(/adicione a primeira tarefa/i)).toBeInTheDocument();
  });
  it("prompts to create the first list when there are no lists", () => {
    render(<EmptyState hasLists={false} />);
    expect(screen.getByText(/crie sua primeira lista/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/EmptyState.test.tsx`
Expected: FAIL — cannot find module `./EmptyState`.

- [ ] **Step 3: Write the CSS Module**

```css
/* src/components/EmptyState.module.css */
.empty {
  text-align: center;
  color: var(--text-3);
  font-size: 14px;
  padding: 40px 0;
}
```

- [ ] **Step 4: Write the component**

```tsx
// src/components/EmptyState.tsx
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
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/components/EmptyState.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
git add src/components/EmptyState.tsx src/components/EmptyState.module.css src/components/EmptyState.test.tsx
git commit -m "feat: add EmptyState component"
```

---

## Task 16: Compose the workspace in page.tsx

**Files:**
- Modify: `src/app/page.tsx` (full replacement)
- Create: `src/app/page.module.css` (replace the leftover starter contents entirely)

- [ ] **Step 1: Replace `src/app/page.module.css`** (remove all starter leftovers)

```css
/* src/app/page.module.css */
.sectionLabel {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-4);
  margin: 20px 0 10px;
}
.list {
  list-style: none;
  padding: 0;
  margin: 0;
}
```

- [ ] **Step 2: Replace `src/app/page.tsx`**

```tsx
// src/app/page.tsx
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { sortTasks, type Task } from "@/lib/domain/tasks";
import { partitionByCompletion } from "@/lib/domain/grouping";
import { resolveTheme, THEME_COOKIE } from "@/lib/theme";
import { AppShell } from "@/components/AppShell";
import { TabBar } from "@/components/TabBar";
import { ListHeader } from "@/components/ListHeader";
import { TaskForm } from "@/components/TaskForm";
import { TaskItem } from "@/components/TaskItem";
import { EmptyState } from "@/components/EmptyState";
import styles from "./page.module.css";

function buildHideHref(activeId: string | null, hideDone: boolean): string {
  const params = new URLSearchParams();
  if (activeId) params.set("list", activeId);
  if (!hideDone) params.set("hide", "1"); // link flips the current state
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ list?: string; hide?: string }>;
}) {
  const { list, hide } = await searchParams;
  const activeId = list ?? null;
  const hideDone = hide === "1";

  const theme = resolveTheme((await cookies()).get(THEME_COOKIE)?.value);
  const supabase = await createClient();

  const { data: lists } = await supabase.from("lists").select("id,name").order("name");
  let query = supabase.from("tasks").select("*");
  if (activeId) query = query.eq("list_id", activeId);
  const { data: tasks } = await query;

  const sorted = sortTasks((tasks ?? []) as Task[]);
  const { open, completed } = partitionByCompletion(sorted);
  const visibleCompleted = hideDone ? [] : completed;
  const now = new Date();

  const activeName = activeId
    ? (lists ?? []).find((l) => l.id === activeId)?.name ?? "Lista"
    : "Todas";
  const isEmpty = open.length === 0 && visibleCompleted.length === 0;

  return (
    <AppShell theme={theme}>
      <TabBar lists={lists ?? []} activeId={activeId} />
      <ListHeader
        name={activeName}
        openCount={open.length}
        hideDone={hideDone}
        hideHref={buildHideHref(activeId, hideDone)}
      />
      <TaskForm listId={activeId} />

      {isEmpty ? (
        <EmptyState hasLists={(lists ?? []).length > 0} />
      ) : (
        <>
          <ul className={styles.list}>
            {open.map((t) => (
              <TaskItem key={t.id} task={t} today={now} />
            ))}
          </ul>
          {visibleCompleted.length > 0 && (
            <>
              <div className={styles.sectionLabel}>Concluídas</div>
              <ul className={styles.list}>
                {visibleCompleted.map((t) => (
                  <TaskItem key={t.id} task={t} today={now} />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </AppShell>
  );
}
```

- [ ] **Step 3: Run the full test suite**

Run: `npm test`
Expected: PASS — all component/domain tests green (integration/RLS tests behave as before; they require Supabase env and are unchanged by this task).

- [ ] **Step 4: Verify the build compiles**

Run: `npm run build`
Expected: build succeeds.

- [ ] **Step 5: Manual end-to-end check**

Run: `npm run dev`, log in, and confirm:
- Top bar shows the brand and the theme toggle + Sair.
- Clicking the theme toggle flips dark/light and the choice survives a reload.
- Lists render as pills; "+ Nova lista" opens the popover and creates a list.
- Adding a task works; focusing the quick-add reveals priority/date.
- Completed tasks appear under "Concluídas"; the switch hides/shows them.
- An empty list shows the EmptyState message.

- [ ] **Step 6: Commit**

```bash
git add src/app/page.tsx src/app/page.module.css
git commit -m "feat: compose redesigned workspace (shell, tabs, header, grouping, empty state)"
```

---

## Task 17: Coherent login page

**Files:**
- Modify: `src/app/login/page.tsx` (full replacement)
- Create: `src/app/login/login.module.css`

- [ ] **Step 1: Write the CSS Module**

```css
/* src/app/login/login.module.css */
.wrap {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.card {
  width: 100%;
  max-width: 320px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 28px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.title { font-size: 20px; font-weight: 600; color: var(--text-1); }
.error { color: var(--due-overdue); font-size: 13px; }
.form { display: grid; gap: 10px; }
.input {
  background: var(--bg-block);
  border: 1px solid var(--border);
  color: var(--text-2);
  border-radius: var(--radius-sm);
  padding: 9px 10px;
  font-size: 14px;
}
.input::placeholder { color: var(--text-4); }
.submit {
  background: var(--accent);
  color: #fff;
  border: none;
  border-radius: var(--radius-sm);
  padding: 10px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}
```

- [ ] **Step 2: Replace `src/app/login/page.tsx`**

```tsx
// src/app/login/page.tsx
import { login } from "./actions";
import styles from "./login.module.css";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <h1 className={styles.title}>Entrar</h1>
        {error && <p className={styles.error}>Login inválido. Tente de novo.</p>}
        <form action={login} className={styles.form}>
          <input name="email" type="email" placeholder="email" required className={styles.input} />
          <input name="password" type="password" placeholder="senha" required className={styles.input} />
          <button type="submit" className={styles.submit}>Entrar</button>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Verify the build compiles**

Run: `npm run build`
Expected: build succeeds.

- [ ] **Step 4: Manual check**

Run: `npm run dev`, visit `/login` (log out first if needed). The card should use the dark surface and accent button, consistent with the workspace.

- [ ] **Step 5: Commit**

```bash
git add src/app/login/page.tsx src/app/login/login.module.css
git commit -m "feat: restyle login to match the app shell"
```

---

## Final verification

- [ ] **Run the whole suite:** `npm test` — everything green.
- [ ] **Build:** `npm run build` — succeeds.
- [ ] **Manual sweep** (see Task 16 Step 5) once more in both themes.

## Self-review notes (author)

- **Spec coverage:** tokens+theme (Tasks 1–4, 3), TopBar/account/theme toggle (Tasks 4–6), pill tabs + "Todas" + "+ Nova lista" (Task 12), ListHeader + count + hide-completed (Task 13), quick-add (Task 14), TaskItem block + dot + due incl. "Atrasada" (Tasks 8–11), completed grouping (Tasks 7, 16), empty states (Task 15), login coherence (Task 17), accessibility (focus ring in Task 3, aria-labels in Tasks 4/9/11/13, reduced-motion in Task 3), lang=pt-BR (Task 3). Light theme in scope (Task 3 tokens + toggle). Out-of-scope items (notes/tags/subtasks) intentionally absent.
- **Type consistency:** `Theme` used consistently (Tasks 1,2,4,6,16); `resolveTheme`/`THEME_COOKIE` shared; `partitionByCompletion` shape `{ open, completed }` used in Task 16; `formatDueShort` consumed by DueBadge (Tasks 8,10); `PriorityDot`/`DueBadge` props match TaskItem usage (Task 11).
- **No placeholders:** every step ships real code/commands.
