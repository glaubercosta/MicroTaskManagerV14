import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { NewListForm } from "./NewListForm";

describe("NewListForm", () => {
  it("renders a name input and a create button", () => {
    render(<NewListForm />);
    expect(screen.getByPlaceholderText("Nova lista")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /criar/i })).toBeInTheDocument();
  });
});
