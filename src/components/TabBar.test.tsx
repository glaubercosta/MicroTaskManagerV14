import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TabBar } from "./TabBar";

describe("TabBar", () => {
  it("renders 'Todas' plus each list name", () => {
    render(<TabBar lists={[{ id: "1", name: "Trabalho" }]} activeId={null} />);
    expect(screen.getByText("Todas")).toBeInTheDocument();
    expect(screen.getByText("Trabalho")).toBeInTheDocument();
  });
  it("offers a '+ Nova lista' affordance", () => {
    render(<TabBar lists={[]} activeId={null} />);
    expect(screen.getByText("+ Nova lista")).toBeInTheDocument();
  });
});
