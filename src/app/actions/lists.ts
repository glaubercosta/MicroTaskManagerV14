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
