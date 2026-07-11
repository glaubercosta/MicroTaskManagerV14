import { describe, it, expect, beforeAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// service_role client — BYPASSES RLS. Used only for setup (creating users)
// and for independent verification, never for the isolation assertions.
const admin = createClient(url, serviceKey);

const PASSWORD = "password123";

describe("tasks RLS isolation between users", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const emailA = `rls-a-${suffix}@example.com`;
  const emailB = `rls-b-${suffix}@example.com`;

  let userAId: string;
  let userBId: string;
  let clientA: SupabaseClient;
  let clientB: SupabaseClient;
  let taskAId: string;

  beforeAll(async () => {
    // 1. Create two confirmed users via the admin (service_role) client.
    const { data: aData, error: aErr } = await admin.auth.admin.createUser({
      email: emailA,
      password: PASSWORD,
      email_confirm: true,
    });
    expect(aErr).toBeNull();
    userAId = aData.user!.id;

    const { data: bData, error: bErr } = await admin.auth.admin.createUser({
      email: emailB,
      password: PASSWORD,
      email_confirm: true,
    });
    expect(bErr).toBeNull();
    userBId = bData.user!.id;

    // 2. Authenticated client for A (its own instance + isolated storage so
    // A's and B's JWTs don't clash under the shared jsdom localStorage).
    clientA = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        storageKey: `sb-rls-a-${suffix}`,
      },
    });
    const { error: signInAErr } = await clientA.auth.signInWithPassword({
      email: emailA,
      password: PASSWORD,
    });
    expect(signInAErr).toBeNull();

    // A inserts its own task — satisfies WITH CHECK (auth.uid() === A.id).
    const { data: insertData, error: insertErr } = await clientA
      .from("tasks")
      .insert({ user_id: userAId, title: "A secret task" })
      .select()
      .single();
    expect(insertErr).toBeNull();
    expect(insertData!.title).toBe("A secret task");
    taskAId = insertData!.id;

    // 3. Separate authenticated client for B (isolated storage).
    clientB = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        storageKey: `sb-rls-b-${suffix}`,
      },
    });
    const { error: signInBErr } = await clientB.auth.signInWithPassword({
      email: emailB,
      password: PASSWORD,
    });
    expect(signInBErr).toBeNull();
  }, 20000);

  it(
    "positive control: A can read its own task",
    async () => {
      const { data, error } = await clientA.from("tasks").select("*");
      expect(error).toBeNull();
      const ids = (data ?? []).map((t) => t.id);
      expect(ids).toContain(taskAId);
    },
    20000,
  );

  it(
    "B cannot READ A's task (RLS filters it out)",
    async () => {
      const { data, error } = await clientB.from("tasks").select("*");
      // RLS returns an empty/filtered set rather than an error for SELECT.
      expect(error).toBeNull();
      const ids = (data ?? []).map((t) => t.id);
      expect(ids).not.toContain(taskAId);
    },
    20000,
  );

  it(
    "B cannot UPDATE A's task (affects zero rows; A's data unchanged)",
    async () => {
      const { data, error } = await clientB
        .from("tasks")
        .update({ title: "hacked" })
        .eq("id", taskAId)
        .select();

      // RLS makes the update match zero rows: no error, empty data.
      expect(error).toBeNull();
      expect(data ?? []).toHaveLength(0);

      // Independent verification via admin: A's task is unchanged.
      const { data: adminRead, error: adminErr } = await admin
        .from("tasks")
        .select("*")
        .eq("id", taskAId)
        .single();
      expect(adminErr).toBeNull();
      expect(adminRead!.title).toBe("A secret task");
    },
    20000,
  );

  it(
    "B cannot INSERT a task spoofing A's user_id (WITH CHECK rejects)",
    async () => {
      const { data, error } = await clientB
        .from("tasks")
        .insert({ user_id: userAId, title: "B spoofing A" })
        .select();

      // Either the WITH CHECK policy errors, or nothing is inserted.
      const succeeded = !error && (data ?? []).length > 0;
      expect(succeeded).toBe(false);

      // Independent verification: no such spoofed task exists.
      const { data: adminRead } = await admin
        .from("tasks")
        .select("*")
        .eq("user_id", userAId)
        .eq("title", "B spoofing A");
      expect(adminRead ?? []).toHaveLength(0);
    },
    20000,
  );
});
