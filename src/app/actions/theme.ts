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
