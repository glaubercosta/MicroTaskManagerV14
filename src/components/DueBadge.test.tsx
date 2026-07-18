import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DueBadge } from "./DueBadge";

const today = new Date("2026-07-18T12:00:00Z");

describe("DueBadge", () => {
  it("shows 'Hoje' for a task due today", () => {
    render(<DueBadge due="2026-07-18" today={today} />);
    expect(screen.getByText("Hoje")).toBeInTheDocument();
  });
  it("shows 'Atrasada' for an overdue task", () => {
    render(<DueBadge due="2026-07-01" today={today} />);
    expect(screen.getByText("Atrasada")).toBeInTheDocument();
  });
  it("shows a short date for an upcoming task", () => {
    render(<DueBadge due="2026-08-02" today={today} />);
    expect(screen.getByText("02/08")).toBeInTheDocument();
  });
  it("renders nothing when there is no due date", () => {
    const { container } = render(<DueBadge due={null} today={today} />);
    expect(container).toBeEmptyDOMElement();
  });
});
