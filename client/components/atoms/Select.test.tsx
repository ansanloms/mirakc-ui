import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Select from "./Select.tsx";

function renderSelect(props: Partial<React.ComponentProps<typeof Select>> = {}) {
  return render(
    <Select aria-label="取得元" {...props}>
      <option value="a">A</option>
      <option value="b">B</option>
    </Select>,
  );
}

describe("Select", () => {
  it("選択で onChange が発火する", () => {
    const onChange = vi.fn();
    renderSelect({ onChange });
    fireEvent.change(screen.getByRole("combobox", { name: "取得元" }), { target: { value: "b" } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("invalid では aria-invalid を付け、既定では付けない", () => {
    const { unmount } = renderSelect();
    expect(screen.getByRole("combobox").hasAttribute("aria-invalid")).toBe(false);
    unmount();
    renderSelect({ invalid: true });
    expect(screen.getByRole("combobox").getAttribute("aria-invalid")).toBe("true");
  });

  it("disabled を反映する", () => {
    renderSelect({ disabled: true });
    expect((screen.getByRole("combobox") as HTMLSelectElement).disabled).toBe(true);
  });
});
