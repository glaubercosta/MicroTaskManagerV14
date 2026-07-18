import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PriorityDot } from "./PriorityDot";

describe("PriorityDot", () => {
  it("exposes the priority as an accessible label (not color-only)", () => {
    render(<PriorityDot priority="high" />);
    expect(screen.getByLabelText("Prioridade alta")).toBeInTheDocument();
  });
  it("labels medium and low too", () => {
    const { rerender } = render(<PriorityDot priority="medium" />);
    expect(screen.getByLabelText("Prioridade média")).toBeInTheDocument();
    rerender(<PriorityDot priority="low" />);
    expect(screen.getByLabelText("Prioridade baixa")).toBeInTheDocument();
  });
});
