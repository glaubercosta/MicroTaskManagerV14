import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TaskActions } from "./TaskActions";
import type { Task } from "@/lib/domain/tasks";

const task: Task = {
  id: "1", user_id: "u", list_id: null, title: "Pagar boleto",
  priority: "high", due_date: null, status: "new", created_at: "",
};

describe("TaskActions", () => {
  it("shows a status selector with the four statuses", () => {
    render(<TaskActions task={task} />);
    const select = screen.getByLabelText("status") as HTMLSelectElement;
    const values = Array.from(select.options).map((o) => o.value);
    expect(values).toEqual(["new", "working", "done", "canceled"]);
  });
  it("shows a delete button", () => {
    render(<TaskActions task={task} />);
    expect(screen.getByRole("button", { name: /apagar/i })).toBeInTheDocument();
  });
});
