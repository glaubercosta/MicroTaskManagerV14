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
