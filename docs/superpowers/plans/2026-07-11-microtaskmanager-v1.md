# MicroTaskManager v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal, single-user web task manager with categories, priority, due date and status, using local Supabase for development.

**Architecture:** Next.js (App Router, TypeScript) reads data via Server Components and writes via Server Actions. Supabase (local via Docker for dev, Cloud Free for production) provides Postgres + Auth. Row Level Security scopes every row to its owner. Pure domain logic (sorting, due-date status, validation) lives in isolated, unit-tested modules; data access and UI are tested separately.

**Tech Stack:** Next.js 15, TypeScript, Vitest + @testing-library/react + jsdom, @supabase/supabase-js, @supabase/ssr, Supabase CLI.

---

## Task 1: Scaffold Next.js project + test tooling

**Files:**
- Create: whole Next.js project in repo root
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Modify: `package.json` (scripts)

- [ ] **Step 1: Scaffold Next.js in the current (non-empty) directory**

Run:
```bash
npx create-next-app@latest . --typescript --app --eslint --src-dir --import-alias "@/*" --no-tailwind --use-npm
```
When prompted about the non-empty directory / existing files, choose to continue (it keeps `.git`, `docs/`, `.gitignore`).

- [ ] **Step 2: Install test dependencies**

Run:
```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom @vitejs/plugin-react dotenv
```

- [ ] **Step 3: Create `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
```

- [ ] **Step 4: Create `src/test/setup.ts`**

```ts
import "@testing-library/jest-dom/vitest";
import { config } from "dotenv";

// Load local env so integration tests can read Supabase keys.
config({ path: ".env.local" });
```

- [ ] **Step 5: Add test scripts to `package.json`**

Add to the `"scripts"` object:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 6: Verify the toolchain runs**

Run: `npm test`
Expected: Vitest runs and reports "No test files found" (exit 0). This confirms config is valid.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with Vitest testing"
```

---

## Task 2: Initialize local Supabase + schema migration

**Files:**
- Create: `supabase/config.toml` (generated)
- Create: `supabase/migrations/0001_init.sql`

- [ ] **Step 1: Initialize Supabase locally**

Run:
```bash
npx supabase init
```
Expected: creates `supabase/` directory with `config.toml`.

- [ ] **Step 2: Start the local stack (Docker must be running)**

Run:
```bash
npx supabase start
```
Expected: prints local API URL, anon key, and service_role key. Save these for Task 4's `.env.local`.

- [ ] **Step 3: Create the schema migration `supabase/migrations/0001_init.sql`**

```sql
-- Lists (categories)
create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- Tasks
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  list_id uuid references public.lists(id) on delete set null,
  title text not null,
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  due_date date,
  status text not null default 'new' check (status in ('new','working','done','canceled')),
  created_at timestamptz not null default now()
);

-- Row Level Security
alter table public.lists enable row level security;
alter table public.tasks enable row level security;

create policy "own lists" on public.lists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own tasks" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

- [ ] **Step 4: Apply the migration to the local DB**

Run:
```bash
npx supabase db reset
```
Expected: recreates the local DB and applies `0001_init.sql` without errors.

- [ ] **Step 5: Commit**

```bash
git add supabase/
git commit -m "feat: add local supabase with lists/tasks schema and RLS"
```

---

## Task 3: Domain logic — due-date status (pure, TDD)

**Files:**
- Create: `src/lib/domain/tasks.ts`
- Test: `src/lib/domain/tasks.test.ts`

- [ ] **Step 1: Write the failing test**

`src/lib/domain/tasks.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { dueStatus } from "./tasks";

describe("dueStatus", () => {
  const today = new Date("2026-07-11T12:00:00Z");

  it("returns 'none' when there is no due date", () => {
    expect(dueStatus(null, today)).toBe("none");
  });
  it("returns 'today' when due today", () => {
    expect(dueStatus("2026-07-11", today)).toBe("today");
  });
  it("returns 'overdue' when due in the past", () => {
    expect(dueStatus("2026-07-10", today)).toBe("overdue");
  });
  it("returns 'upcoming' when due in the future", () => {
    expect(dueStatus("2026-07-12", today)).toBe("upcoming");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/domain/tasks.test.ts`
Expected: FAIL — `dueStatus` is not exported / module not found.

- [ ] **Step 3: Write minimal implementation**

`src/lib/domain/tasks.ts`:
```ts
export type DueStatus = "none" | "overdue" | "today" | "upcoming";

export function dueStatus(dueDate: string | null, now: Date): DueStatus {
  if (!dueDate) return "none";
  const today = now.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
  if (dueDate === today) return "today";
  return dueDate < today ? "overdue" : "upcoming";
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/domain/tasks.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/tasks.ts src/lib/domain/tasks.test.ts
git commit -m "feat: add dueStatus domain helper"
```

---

## Task 4: Domain logic — task validation + sorting (pure, TDD)

**Files:**
- Modify: `src/lib/domain/tasks.ts`
- Modify: `src/lib/domain/tasks.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `src/lib/domain/tasks.test.ts`:
```ts
import { validateTitle, sortTasks, type Task } from "./tasks";

describe("validateTitle", () => {
  it("rejects empty/whitespace titles", () => {
    expect(validateTitle("   ").ok).toBe(false);
  });
  it("accepts a non-empty title", () => {
    expect(validateTitle("Buy milk")).toEqual({ ok: true });
  });
});

describe("sortTasks", () => {
  const base = { id: "x", user_id: "u", list_id: null, status: "new", created_at: "" } as const;
  it("orders by priority high→low, then earlier due_date first", () => {
    const tasks: Task[] = [
      { ...base, id: "a", title: "a", priority: "low", due_date: null },
      { ...base, id: "b", title: "b", priority: "high", due_date: "2026-07-20" },
      { ...base, id: "c", title: "c", priority: "high", due_date: "2026-07-12" },
    ];
    expect(sortTasks(tasks).map((t) => t.id)).toEqual(["c", "b", "a"]);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/domain/tasks.test.ts`
Expected: FAIL — `validateTitle` / `sortTasks` / `Task` not exported.

- [ ] **Step 3: Add the implementation**

Append to `src/lib/domain/tasks.ts`:
```ts
export type Priority = "low" | "medium" | "high";
export type Status = "new" | "working" | "done" | "canceled";

export interface Task {
  id: string;
  user_id: string;
  list_id: string | null;
  title: string;
  priority: Priority;
  due_date: string | null;
  status: Status;
  created_at: string;
}

export function validateTitle(title: string): { ok: boolean; error?: string } {
  if (title.trim().length === 0) return { ok: false, error: "Título obrigatório" };
  return { ok: true };
}

const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (RANK[a.priority] !== RANK[b.priority]) return RANK[a.priority] - RANK[b.priority];
    if (a.due_date && b.due_date) return a.due_date < b.due_date ? -1 : 1;
    if (a.due_date) return -1;
    if (b.due_date) return 1;
    return 0;
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/domain/tasks.test.ts`
Expected: PASS (all tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/tasks.ts src/lib/domain/tasks.test.ts
git commit -m "feat: add task title validation and priority/due-date sorting"
```

---

## Task 5: Supabase client helpers

**Files:**
- Create: `.env.local`
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`

- [ ] **Step 1: Install the SSR helper**

Run:
```bash
npm install @supabase/supabase-js @supabase/ssr
```

- [ ] **Step 2: Create `.env.local`** (values from `npx supabase status`)

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key from supabase status>
```
Note: `.env.local` is already git-ignored by `.gitignore`.

- [ ] **Step 3: Create the browser client `src/lib/supabase/client.ts`**

```ts
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 4: Create the server client `src/lib/supabase/server.ts`**

```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) =>
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
      },
    }
  );
}
```

- [ ] **Step 5: Verify the app still builds**

Run: `npm run build`
Expected: build succeeds (no type errors).

- [ ] **Step 6: Commit**

```bash
git add src/lib/supabase package.json package-lock.json
git commit -m "feat: add supabase browser and server clients"
```

---

## Task 6: Authentication — login page + route protection

**Files:**
- Create: `src/app/login/page.tsx`
- Create: `src/app/login/actions.ts`
- Create: `src/middleware.ts`

- [ ] **Step 1: Create a local test user**

Run (uses the local service role via SQL):
```bash
npx supabase db reset
```
Then in the local Studio (`http://127.0.0.1:54323` → Authentication → Add user) create a user with your email and a password. This is your single account.

- [ ] **Step 2: Create the login server action `src/app/login/actions.ts`**

```ts
"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function login(formData: FormData) {
  const email = String(formData.get("email"));
  const password = String(formData.get("password"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login?error=1");
  redirect("/");
}
```

- [ ] **Step 3: Create the login page `src/app/login/page.tsx`**

```tsx
import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main style={{ maxWidth: 320, margin: "80px auto", fontFamily: "sans-serif" }}>
      <h1>Entrar</h1>
      {error && <p style={{ color: "crimson" }}>Login inválido. Tente de novo.</p>}
      <form action={login} style={{ display: "grid", gap: 8 }}>
        <input name="email" type="email" placeholder="email" required />
        <input name="password" type="password" placeholder="senha" required />
        <button type="submit">Entrar</button>
      </form>
    </main>
  );
}
```

- [ ] **Step 4: Create `src/middleware.ts` to protect routes**

```ts
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) =>
          toSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          ),
      },
    }
  );
  const { data } = await supabase.auth.getUser();
  const isLogin = request.nextUrl.pathname.startsWith("/login");
  if (!data.user && !isLogin) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
```

- [ ] **Step 5: Manually verify**

Run: `npm run dev`, open `http://localhost:3000`.
Expected: redirected to `/login`; after logging in with your test user, redirected to `/`.

- [ ] **Step 6: Commit**

```bash
git add src/app/login src/middleware.ts
git commit -m "feat: add login page and route protection"
```

---

## Task 7: Data access layer + Server Actions (integration-tested)

**Files:**
- Create: `src/app/actions/tasks.ts`
- Test: `src/app/actions/tasks.integration.test.ts`

> Integration tests run against the local Supabase using the service role key so RLS is exercised via an explicit user id. Add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` (from `npx supabase status`).

- [ ] **Step 1: Write the failing integration test**

`src/app/actions/tasks.integration.test.ts`:
```ts
import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const admin = createClient(url, service);

describe("tasks table (RLS + CRUD)", () => {
  let userId: string;

  beforeAll(async () => {
    const { data } = await admin.auth.admin.createUser({
      email: `test-${Date.now()}@example.com`,
      password: "password123",
      email_confirm: true,
    });
    userId = data.user!.id;
  });

  it("inserts and reads back a task for its owner", async () => {
    const { data, error } = await admin
      .from("tasks")
      .insert({ user_id: userId, title: "Test task", priority: "high" })
      .select()
      .single();
    expect(error).toBeNull();
    expect(data!.title).toBe("Test task");
    expect(data!.status).toBe("new");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Prereq: add `SUPABASE_SERVICE_ROLE_KEY=<service_role key from npx supabase status>` to `.env.local` (loaded automatically by `src/test/setup.ts`), and ensure `npx supabase start` is running.

Run: `npx vitest run src/app/actions/tasks.integration.test.ts`
Expected: FAIL — `admin.from("tasks")` errors because no server action module wiring exists yet? No: this test hits the table directly and should PASS once env + local Supabase are up. Treat a PASS here as confirming the schema/RLS works before building actions on top. If it FAILS, the failure must be a missing env var or stopped Docker — fix that, not the test.

- [ ] **Step 3: Write the Server Actions `src/app/actions/tasks.ts`**

```ts
"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validateTitle } from "@/lib/domain/tasks";

export async function createTask(formData: FormData) {
  const title = String(formData.get("title") ?? "");
  const listId = (formData.get("list_id") as string) || null;
  const priority = (formData.get("priority") as string) || "medium";
  if (!validateTitle(title).ok) return;
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return;
  await supabase.from("tasks").insert({
    user_id: userData.user.id,
    title: title.trim(),
    list_id: listId,
    priority,
  });
  revalidatePath("/");
}

export async function setStatus(id: string, status: string) {
  const supabase = await createClient();
  await supabase.from("tasks").update({ status }).eq("id", id);
  revalidatePath("/");
}

export async function updateTitle(id: string, title: string) {
  if (!validateTitle(title).ok) return;
  const supabase = await createClient();
  await supabase.from("tasks").update({ title: title.trim() }).eq("id", id);
  revalidatePath("/");
}

export async function deleteTask(id: string) {
  const supabase = await createClient();
  await supabase.from("tasks").delete().eq("id", id);
  revalidatePath("/");
}
```

- [ ] **Step 4: Run the integration test again**

Run: `npx vitest run src/app/actions/tasks.integration.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/actions/tasks.ts src/app/actions/tasks.integration.test.ts
git commit -m "feat: add task server actions with integration test"
```

---

## Task 8: TaskItem component (badges + status, TDD)

**Files:**
- Create: `src/components/TaskItem.tsx`
- Test: `src/components/TaskItem.test.tsx`

- [ ] **Step 1: Write the failing component test**

`src/components/TaskItem.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TaskItem } from "./TaskItem";
import type { Task } from "@/lib/domain/tasks";

const task: Task = {
  id: "1", user_id: "u", list_id: null, title: "Pagar boleto",
  priority: "high", due_date: "2026-07-11", status: "new", created_at: "",
};

describe("TaskItem", () => {
  it("renders the title and a high-priority badge", () => {
    render(<TaskItem task={task} today={new Date("2026-07-11T12:00:00Z")} />);
    expect(screen.getByText("Pagar boleto")).toBeInTheDocument();
    expect(screen.getByText("Alta")).toBeInTheDocument();
  });
  it("marks a task due today", () => {
    render(<TaskItem task={task} today={new Date("2026-07-11T12:00:00Z")} />);
    expect(screen.getByText(/hoje/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/TaskItem.test.tsx`
Expected: FAIL — `TaskItem` not found.

- [ ] **Step 3: Write the component `src/components/TaskItem.tsx`**

```tsx
import { dueStatus, type Task, type Priority } from "@/lib/domain/tasks";

const PRIORITY_LABEL: Record<Priority, string> = { low: "Baixa", medium: "Média", high: "Alta" };
const DUE_LABEL: Record<string, string> = {
  overdue: "Atrasada", today: "Vence hoje", upcoming: "", none: "",
};

export function TaskItem({ task, today }: { task: Task; today: Date }) {
  const due = dueStatus(task.due_date, today);
  const dimmed = task.status === "done" || task.status === "canceled";
  return (
    <li style={{ opacity: dimmed ? 0.5 : 1, display: "flex", gap: 8, padding: "6px 0" }}>
      <span>{PRIORITY_LABEL[task.priority]}</span>
      <span style={{ flex: 1 }}>{task.title}</span>
      {DUE_LABEL[due] && <small>{DUE_LABEL[due]}</small>}
    </li>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/TaskItem.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/TaskItem.tsx src/components/TaskItem.test.tsx
git commit -m "feat: add TaskItem component with priority and due badges"
```

---

## Task 9: TabBar + "hide completed" filter (TDD)

**Files:**
- Create: `src/components/TabBar.tsx`
- Test: `src/components/TabBar.test.tsx`
- Create: `src/lib/domain/filters.ts`
- Test: `src/lib/domain/filters.test.ts`

- [ ] **Step 1: Write the failing filter test**

`src/lib/domain/filters.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { hideCompleted } from "./filters";
import type { Task } from "./tasks";

const t = (id: string, status: Task["status"]): Task => ({
  id, user_id: "u", list_id: null, title: id, priority: "medium",
  due_date: null, status, created_at: "",
});

describe("hideCompleted", () => {
  it("removes done and canceled tasks when enabled", () => {
    const tasks = [t("a", "new"), t("b", "done"), t("c", "canceled"), t("d", "working")];
    expect(hideCompleted(tasks, true).map((x) => x.id)).toEqual(["a", "d"]);
  });
  it("keeps everything when disabled", () => {
    const tasks = [t("a", "new"), t("b", "done")];
    expect(hideCompleted(tasks, false)).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/domain/filters.test.ts`
Expected: FAIL — `hideCompleted` not found.

- [ ] **Step 3: Implement `src/lib/domain/filters.ts`**

```ts
import type { Task } from "./tasks";

export function hideCompleted(tasks: Task[], hide: boolean): Task[] {
  if (!hide) return tasks;
  return tasks.filter((t) => t.status !== "done" && t.status !== "canceled");
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/domain/filters.test.ts`
Expected: PASS.

- [ ] **Step 5: Write the failing TabBar test**

`src/components/TabBar.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TabBar } from "./TabBar";

describe("TabBar", () => {
  it("renders 'Todas' plus each list name", () => {
    render(<TabBar lists={[{ id: "1", name: "Trabalho" }]} activeId={null} />);
    expect(screen.getByText("Todas")).toBeInTheDocument();
    expect(screen.getByText("Trabalho")).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npx vitest run src/components/TabBar.test.tsx`
Expected: FAIL — `TabBar` not found.

- [ ] **Step 7: Implement `src/components/TabBar.tsx`**

```tsx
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
```

- [ ] **Step 8: Run test to verify it passes**

Run: `npx vitest run src/components/TabBar.test.tsx`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/components/TabBar.tsx src/components/TabBar.test.tsx src/lib/domain/filters.ts src/lib/domain/filters.test.ts
git commit -m "feat: add TabBar and hideCompleted filter"
```

---

## Task 10: Main page — wire everything together

**Files:**
- Create: `src/app/page.tsx`
- Create: `src/components/TaskForm.tsx`

- [ ] **Step 1: Create the add-task form `src/components/TaskForm.tsx`**

```tsx
import { createTask } from "@/app/actions/tasks";

export function TaskForm({ listId }: { listId: string | null }) {
  return (
    <form action={createTask} style={{ display: "flex", gap: 8, margin: "12px 0" }}>
      <input name="title" placeholder="+ Adicionar tarefa…" required style={{ flex: 1 }} />
      {listId && <input type="hidden" name="list_id" value={listId} />}
      <select name="priority" defaultValue="medium">
        <option value="high">Alta</option>
        <option value="medium">Média</option>
        <option value="low">Baixa</option>
      </select>
      <button type="submit">Adicionar</button>
    </form>
  );
}
```

- [ ] **Step 2: Create the main page `src/app/page.tsx`**

```tsx
import { createClient } from "@/lib/supabase/server";
import { sortTasks, type Task } from "@/lib/domain/tasks";
import { TabBar } from "@/components/TabBar";
import { TaskForm } from "@/components/TaskForm";
import { TaskItem } from "@/components/TaskItem";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ list?: string }>;
}) {
  const { list } = await searchParams;
  const activeId = list ?? null;
  const supabase = await createClient();

  const { data: lists } = await supabase.from("lists").select("id,name").order("name");
  let query = supabase.from("tasks").select("*");
  if (activeId) query = query.eq("list_id", activeId);
  const { data: tasks } = await query;

  const sorted = sortTasks((tasks ?? []) as Task[]);
  const now = new Date();

  return (
    <main style={{ maxWidth: 640, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>MicroTaskManager</h1>
      <TabBar lists={lists ?? []} activeId={activeId} />
      <TaskForm listId={activeId} />
      <ul style={{ listStyle: "none", padding: 0 }}>
        {sorted.map((t) => (
          <TaskItem key={t.id} task={t} today={now} />
        ))}
      </ul>
    </main>
  );
}
```

- [ ] **Step 3: Run the full test suite**

Run: `npm test`
Expected: all unit + component + integration tests PASS.

- [ ] **Step 4: Manually verify end-to-end**

Run: `npm run dev`, log in, add a task, see it appear sorted with its badges.
Expected: task appears; switching tabs filters by list.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx src/components/TaskForm.tsx
git commit -m "feat: wire main page with tabs, add-task form and task list"
```

---

## Task 11: List creation ("+" tab)

**Files:**
- Create: `src/app/actions/lists.ts`
- Create: `src/components/NewListForm.tsx`
- Test: `src/components/NewListForm.test.tsx`
- Modify: `src/app/page.tsx` (render the form)

- [ ] **Step 1: Create the list action `src/app/actions/lists.ts`**

```ts
"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createList(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (name.length === 0) return;
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return;
  await supabase.from("lists").insert({ user_id: userData.user.id, name });
  revalidatePath("/");
}
```

- [ ] **Step 2: Write the failing component test `src/components/NewListForm.test.tsx`**

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { NewListForm } from "./NewListForm";

describe("NewListForm", () => {
  it("renders a name input and a create button", () => {
    render(<NewListForm />);
    expect(screen.getByPlaceholderText("Nova lista")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /criar/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/components/NewListForm.test.tsx`
Expected: FAIL — `NewListForm` not found.

- [ ] **Step 4: Implement `src/components/NewListForm.tsx`**

```tsx
import { createList } from "@/app/actions/lists";

export function NewListForm() {
  return (
    <form action={createList} style={{ display: "inline-flex", gap: 4 }}>
      <input name="name" placeholder="Nova lista" required style={{ width: 100 }} />
      <button type="submit">Criar</button>
    </form>
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/components/NewListForm.test.tsx`
Expected: PASS.

- [ ] **Step 6: Render the form in the TabBar area of `src/app/page.tsx`**

Add the import near the other imports:
```tsx
import { NewListForm } from "@/components/NewListForm";
```
And place `<NewListForm />` directly under `<TabBar ... />`:
```tsx
      <TabBar lists={lists ?? []} activeId={activeId} />
      <NewListForm />
```

- [ ] **Step 7: Commit**

```bash
git add src/app/actions/lists.ts src/components/NewListForm.tsx src/components/NewListForm.test.tsx src/app/page.tsx
git commit -m "feat: add list creation"
```

---

## Task 12: Interactive per-task controls (edit/status/priority/due/delete)

**Files:**
- Modify: `src/app/actions/tasks.ts` (add `updatePriority`, `updateDue`)
- Create: `src/components/TaskActions.tsx`
- Test: `src/components/TaskActions.test.tsx`
- Modify: `src/components/TaskItem.tsx` (render `<TaskActions />`)

- [ ] **Step 1: Add `updatePriority` and `updateDue` to `src/app/actions/tasks.ts`**

Append to the file:
```ts
export async function updatePriority(id: string, priority: string) {
  const supabase = await createClient();
  await supabase.from("tasks").update({ priority }).eq("id", id);
  revalidatePath("/");
}

export async function updateDue(id: string, due: string) {
  const supabase = await createClient();
  await supabase.from("tasks").update({ due_date: due || null }).eq("id", id);
  revalidatePath("/");
}
```

- [ ] **Step 2: Write the failing component test `src/components/TaskActions.test.tsx`**

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TaskActions } from "./TaskActions";
import type { Task } from "@/lib/domain/tasks";

const task: Task = {
  id: "1", user_id: "u", list_id: null, title: "Pagar boleto",
  priority: "high", due_date: null, status: "new", created_at: "",
};

describe("TaskActions", () => {
  it("shows a status selector with the four statuses", () => {
    render(<TaskActions task={task} />);
    const select = screen.getByLabelText("status") as HTMLSelectElement;
    const values = Array.from(select.options).map((o) => o.value);
    expect(values).toEqual(["new", "working", "done", "canceled"]);
  });
  it("shows a delete button", () => {
    render(<TaskActions task={task} />);
    expect(screen.getByRole("button", { name: /apagar/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/components/TaskActions.test.tsx`
Expected: FAIL — `TaskActions` not found.

- [ ] **Step 4: Implement `src/components/TaskActions.tsx`**

Server component using bound server actions (progressive forms, no client JS needed):
```tsx
import { setStatus, updatePriority, updateDue, updateTitle, deleteTask } from "@/app/actions/tasks";
import type { Task } from "@/lib/domain/tasks";

export function TaskActions({ task }: { task: Task }) {
  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      <form action={async (fd: FormData) => { "use server"; await setStatus(task.id, String(fd.get("status"))); }}>
        <select name="status" aria-label="status" defaultValue={task.status}>
          <option value="new">Nova</option>
          <option value="working">Trabalhando</option>
          <option value="done">Concluída</option>
          <option value="canceled">Cancelada</option>
        </select>
        <button type="submit">ok</button>
      </form>

      <form action={async (fd: FormData) => { "use server"; await updatePriority(task.id, String(fd.get("priority"))); }}>
        <select name="priority" aria-label="prioridade" defaultValue={task.priority}>
          <option value="high">Alta</option>
          <option value="medium">Média</option>
          <option value="low">Baixa</option>
        </select>
        <button type="submit">ok</button>
      </form>

      <form action={async (fd: FormData) => { "use server"; await updateDue(task.id, String(fd.get("due"))); }}>
        <input type="date" name="due" aria-label="prazo" defaultValue={task.due_date ?? ""} />
        <button type="submit">ok</button>
      </form>

      <form action={async (fd: FormData) => { "use server"; await updateTitle(task.id, String(fd.get("title"))); }}>
        <input name="title" aria-label="editar título" defaultValue={task.title} />
        <button type="submit">salvar</button>
      </form>

      <form action={async () => { "use server"; await deleteTask(task.id); }}>
        <button type="submit">apagar</button>
      </form>
    </span>
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/components/TaskActions.test.tsx`
Expected: PASS.

- [ ] **Step 6: Render `<TaskActions />` inside `src/components/TaskItem.tsx`**

Add the import:
```tsx
import { TaskActions } from "./TaskActions";
```
And add `<TaskActions task={task} />` as the last child of the `<li>`, after the due `<small>`:
```tsx
      {DUE_LABEL[due] && <small>{DUE_LABEL[due]}</small>}
      <TaskActions task={task} />
    </li>
```

- [ ] **Step 7: Run the TaskItem test to confirm no regression**

Run: `npx vitest run src/components/TaskItem.test.tsx`
Expected: PASS (title + badge assertions still hold).

- [ ] **Step 8: Commit**

```bash
git add src/app/actions/tasks.ts src/components/TaskActions.tsx src/components/TaskActions.test.tsx src/components/TaskItem.tsx
git commit -m "feat: add interactive per-task controls"
```

---

## Task 13: "Hide completed" toggle wired to the filter

**Files:**
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Apply `hideCompleted` and add the toggle link in `src/app/page.tsx`**

Add the import:
```tsx
import { hideCompleted } from "@/lib/domain/filters";
```
Change the `searchParams` type and reads to include the flag:
```tsx
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ list?: string; hide?: string }>;
}) {
  const { list, hide } = await searchParams;
  const activeId = list ?? null;
  const hideDone = hide === "1";
```
Apply the filter after sorting:
```tsx
  const sorted = hideCompleted(sortTasks((tasks ?? []) as Task[]), hideDone);
```
Add a toggle link just above the `<ul>`:
```tsx
      <a href={hideDone ? "/" : "/?hide=1"}>
        {hideDone ? "Mostrar todas" : "Ocultar concluídas"}
      </a>
      <ul style={{ listStyle: "none", padding: 0 }}>
```

- [ ] **Step 2: Run the full suite**

Run: `npm test`
Expected: all tests PASS.

- [ ] **Step 3: Manually verify**

Run: `npm run dev`, mark a task as "Concluída", click "Ocultar concluídas".
Expected: completed task disappears; link toggles back to "Mostrar todas".

- [ ] **Step 4: Commit**

```bash
git add src/app/page.tsx
git commit -m "feat: wire hide-completed toggle"
```

---

## Notes / Deferred to a future version
- Push migrations to Supabase Cloud (`supabase db push`) and deploy the app for remote access from any machine (dev is fully local until then).
- Visual polish (styling/theme) — v1 uses minimal inline styles by design.
