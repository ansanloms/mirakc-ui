import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ConfirmDialog from "./ConfirmDialog.tsx";

const base = {
  open: true,
  title: "削除しますか？",
  confirmLabel: "削除",
  cancelLabel: "キャンセル",
  onConfirm: () => {},
  onCancel: () => {},
};

describe("ConfirmDialog", () => {
  it("題・説明・2 つのボタンを出す", () => {
    render(<ConfirmDialog {...base}>説明の文</ConfirmDialog>);
    expect(screen.getByRole("heading", { name: "削除しますか？" })).toBeTruthy();
    expect(screen.getByText("説明の文")).toBeTruthy();
    expect(screen.getByRole("button", { name: "削除" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "キャンセル" })).toBeTruthy();
  });

  it("開くと確定ボタンにフォーカスが当たる (danger でも)", () => {
    const { rerender } = render(<ConfirmDialog {...base} open={false} danger />);
    rerender(<ConfirmDialog {...base} open danger />);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "削除" }));
  });

  it("説明が無ければ説明を出さない", () => {
    const { container } = render(<ConfirmDialog {...base} />);
    expect(container.querySelector("p")).toBeNull();
  });

  it("足はキャンセル、確定の順", () => {
    const { container } = render(<ConfirmDialog {...base} />);
    const labels = [...container.querySelectorAll("footer button")].map((b) => b.textContent);
    expect(labels).toEqual(["キャンセル", "削除"]);
  });

  it("確定で onConfirm、キャンセルで onCancel を呼ぶ", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog {...base} onConfirm={onConfirm} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: "削除" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "キャンセル" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("danger で確定が danger、そうでなければ primary", () => {
    const { rerender } = render(<ConfirmDialog {...base} danger />);
    expect(screen.getByRole("button", { name: "削除" }).getAttribute("data-variant")).toBe(
      "danger",
    );
    rerender(<ConfirmDialog {...base} />);
    expect(screen.getByRole("button", { name: "削除" }).getAttribute("data-variant")).toBe(
      "primary",
    );
  });

  it("pending で両方のボタンを無効にし、閉じるボタンでも onCancel を呼ばない", () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...base} pending onCancel={onCancel} />);
    expect((screen.getByRole("button", { name: "削除" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "キャンセル" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("閉じるボタンで onCancel を呼ぶ", () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...base} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
