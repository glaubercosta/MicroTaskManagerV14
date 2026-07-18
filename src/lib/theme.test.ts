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
