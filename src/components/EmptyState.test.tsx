import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("prompts to add the first task when lists exist", () => {
    render(<EmptyState hasLists={true} />);
    expect(screen.getByText(/adicione a primeira tarefa/i)).toBeInTheDocument();
  });
  it("prompts to create the first list when there are no lists", () => {
    render(<EmptyState hasLists={false} />);
    expect(screen.getByText(/crie sua primeira lista/i)).toBeInTheDocument();
  });
});
