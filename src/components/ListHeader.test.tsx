import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ListHeader } from "./ListHeader";

describe("ListHeader", () => {
  it("shows the list name and open count", () => {
    render(<ListHeader name="Trabalho" openCount={3} hideDone={false} hideHref="/?hide=1" />);
    expect(screen.getByRole("heading", { name: "Trabalho" })).toBeInTheDocument();
    expect(screen.getByText("3 abertas")).toBeInTheDocument();
  });
  it("uses singular for a single open task", () => {
    render(<ListHeader name="Trabalho" openCount={1} hideDone={false} hideHref="/?hide=1" />);
    expect(screen.getByText("1 aberta")).toBeInTheDocument();
  });
  it("links to the hide/show toggle and reflects state in its label", () => {
    render(<ListHeader name="Trabalho" openCount={2} hideDone={true} hideHref="/" />);
    const link = screen.getByRole("link", { name: /mostrar concluídas/i });
    expect(link).toHaveAttribute("href", "/");
  });
});
