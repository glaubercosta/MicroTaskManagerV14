import { createClient } from "@/lib/supabase/server";
import { sortTasks, type Task } from "@/lib/domain/tasks";
import { TabBar } from "@/components/TabBar";
import { NewListForm } from "@/components/NewListForm";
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
      <NewListForm />
      <TaskForm listId={activeId} />
      <ul style={{ listStyle: "none", padding: 0 }}>
        {sorted.map((t) => (
          <TaskItem key={t.id} task={t} today={now} />
        ))}
      </ul>
    </main>
  );
}
