import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Input from "./Input.tsx";

describe("Input", () => {
  it("属性を透過し、入力で onChange が発火する", () => {
    const onChange = vi.fn();
    render(<Input aria-label="名前" placeholder="入力" onChange={onChange} />);
    const input = screen.getByLabelText("名前");
    expect(input.getAttribute("placeholder")).toBe("入力");
    fireEvent.change(input, { target: { value: "a" } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("invalid では aria-invalid を付け、既定では付けない", () => {
    const { rerender } = render(<Input aria-label="名前" />);
    expect(screen.getByLabelText("名前").hasAttribute("aria-invalid")).toBe(false);
    rerender(<Input aria-label="名前" invalid />);
    expect(screen.getByLabelText("名前").getAttribute("aria-invalid")).toBe("true");
  });

  it("invalid / mono を DOM 属性として出さない", () => {
    render(<Input aria-label="名前" invalid mono />);
    const input = screen.getByLabelText("名前");
    expect(input.hasAttribute("invalid")).toBe(false);
    expect(input.hasAttribute("mono")).toBe(false);
  });

  it("disabled を反映する", () => {
    render(<Input aria-label="名前" disabled />);
    expect((screen.getByLabelText("名前") as HTMLInputElement).disabled).toBe(true);
  });

  it("type=date を受けられる", () => {
    render(<Input aria-label="開始" type="date" />);
    expect(screen.getByLabelText("開始").getAttribute("type")).toBe("date");
  });
});
