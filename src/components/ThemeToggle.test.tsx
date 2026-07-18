import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { setThemeMock } = vi.hoisted(() => ({ setThemeMock: vi.fn() }));
vi.mock("@/app/actions/theme", () => ({ setTheme: setThemeMock }));

import { ThemeToggle } from "./ThemeToggle";

beforeEach(() => setThemeMock.mockClear());

describe("ThemeToggle", () => {
  it("labels the action with the theme it will switch TO", () => {
    render(<ThemeToggle theme="dark" />);
    expect(screen.getByRole("button", { name: /tema claro/i })).toBeInTheDocument();
  });
  it("switches to the opposite theme on click", async () => {
    render(<ThemeToggle theme="dark" />);
    await userEvent.click(screen.getByRole("button"));
    expect(setThemeMock).toHaveBeenCalledWith("light");
  });
});
