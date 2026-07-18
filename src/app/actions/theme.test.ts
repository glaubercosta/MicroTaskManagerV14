import { describe, it, expect, vi, beforeEach } from "vitest";

const { set, revalidatePath } = vi.hoisted(() => ({
  set: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ set }),
}));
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
