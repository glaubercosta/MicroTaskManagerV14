import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/app/actions/theme", () => ({ setTheme: vi.fn() }));
vi.mock("@/app/actions/auth", () => ({ logout: vi.fn() }));

import { AppShell } from "./AppShell";

describe("AppShell", () => {
  it("renders the brand, the theme toggle, a logout control, and its children", () => {
    render(
      <AppShell theme="dark">
        <p>conteúdo</p>
      </AppShell>,
    );
    expect(screen.getByText("MicroTaskManager")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tema/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sair/i })).toBeInTheDocument();
    expect(screen.getByText("conteúdo")).toBeInTheDocument();
  });
});
