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
