import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TaskItem } from "./TaskItem";
import type { Task } from "@/lib/domain/tasks";

const task: Task = {
  id: "1", user_id: "u", list_id: null, title: "Pagar boleto",
  priority: "high", due_date: "2026-07-11", status: "new", created_at: "",
};

const today = new Date("2026-07-11T12:00:00Z");

describe("TaskItem", () => {
  it("renders the title", () => {
    render(<TaskItem task={task} today={today} />);
    expect(screen.getByText("Pagar boleto")).toBeInTheDocument();
  });
  it("shows priority via an accessible label (dot, not text)", () => {
    render(<TaskItem task={task} today={today} />);
    expect(screen.getByLabelText("Prioridade alta")).toBeInTheDocument();
  });
  it("marks a task due today", () => {
    render(<TaskItem task={task} today={today} />);
    expect(screen.getByText(/hoje/i)).toBeInTheDocument();
  });
});
