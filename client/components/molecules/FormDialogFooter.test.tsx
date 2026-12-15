import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import FormDialogFooter from "./FormDialogFooter.tsx";

describe("FormDialogFooter", () => {
  it("取り消しを押すと onCancel を呼ぶ", () => {
    const onCancel = vi.fn();
    render(<FormDialogFooter cancelLabel="取り消し" saveLabel="保存" onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: "取り消し" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("保存は submit ボタンで、既定では押せる", () => {
    render(<FormDialogFooter cancelLabel="取り消し" saveLabel="保存" onCancel={() => {}} />);
    const save = screen.getByRole("button", { name: "保存" }) as HTMLButtonElement;
    expect(save.type).toBe("submit");
    expect(save.disabled).toBe(false);
  });

  it("saveDisabled なら保存を押せない", () => {
    render(
      <FormDialogFooter cancelLabel="取り消し" saveLabel="保存" saveDisabled onCancel={() => {}} />,
    );
    expect((screen.getByRole("button", { name: "保存" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("error があれば alert で出し、無ければ出さない", () => {
    const { rerender } = render(
      <FormDialogFooter cancelLabel="取り消し" saveLabel="保存" onCancel={() => {}} />,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    rerender(
      <FormDialogFooter cancelLabel="取り消し" saveLabel="保存" error="失敗" onCancel={() => {}} />,
    );
    expect(screen.getByRole("alert").textContent).toBe("失敗");
  });
});
