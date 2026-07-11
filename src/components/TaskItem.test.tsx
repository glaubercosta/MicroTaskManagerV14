import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TaskItem } from "./TaskItem";
import type { Task } from "@/lib/domain/tasks";

const task: Task = {
  id: "1", user_id: "u", list_id: null, title: "Pagar boleto",
  priority: "high", due_date: "2026-07-11", status: "new", created_at: "",
};

describe("TaskItem", () => {
  it("renders the title and a high-priority badge", () => {
    render(<TaskItem task={task} today={new Date("2026-07-11T12:00:00Z")} />);
    expect(screen.getByText("Pagar boleto")).toBeInTheDocument();
    expect(screen.getByTestId("priority-label")).toHaveTextContent("Alta");
  });
  it("marks a task due today", () => {
    render(<TaskItem task={task} today={new Date("2026-07-11T12:00:00Z")} />);
    expect(screen.getByText(/hoje/i)).toBeInTheDocument();
  });
});
