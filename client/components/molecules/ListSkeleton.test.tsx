import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ListSkeleton from "./ListSkeleton.tsx";

describe("ListSkeleton", () => {
  it("label を持つ role=status で、行数ぶんの骨組みを出す", () => {
    const { container } = render(<ListSkeleton rows={3} label="読み込み中" />);
    const status = screen.getByRole("status", { name: "読み込み中" });
    expect(status.children).toHaveLength(3);
    // 1 行に題と補足の 2 つ。
    expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(6);
  });
});
