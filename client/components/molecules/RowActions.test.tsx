import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import RowActions from "./RowActions.tsx";

function setup(disabled?: boolean) {
  const props = { onEdit: vi.fn(), onRemove: vi.fn() };
  render(<RowActions editLabel="編集" removeLabel="削除" disabled={disabled} {...props} />);
  return props;
}

describe("RowActions", () => {
  it("編集・削除の順にボタンを出し、押すと各コールバックを呼ぶ", () => {
    const props = setup();
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(["編集", "削除"]);
    fireEvent.click(buttons[0]);
    expect(props.onEdit).toHaveBeenCalledOnce();
    fireEvent.click(buttons[1]);
    expect(props.onRemove).toHaveBeenCalledOnce();
  });

  it("disabled なら 2 つとも押せない", () => {
    const props = setup(true);
    for (const button of screen.getAllByRole("button")) {
      expect((button as HTMLButtonElement).disabled).toBe(true);
      fireEvent.click(button);
    }
    expect(props.onEdit).not.toHaveBeenCalled();
    expect(props.onRemove).not.toHaveBeenCalled();
  });
});
