"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validateTitle } from "@/lib/domain/tasks";

export async function createTask(formData: FormData) {
  const title = String(formData.get("title") ?? "");
  const listId = (formData.get("list_id") as string) || null;
  const priority = (formData.get("priority") as string) || "medium";
  const dueDate = (formData.get("due_date") as string) || null;
  if (!validateTitle(title).ok) return;
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return;
  await supabase.from("tasks").insert({
    user_id: userData.user.id,
    title: title.trim(),
    list_id: listId,
    priority,
    due_date: dueDate,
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
