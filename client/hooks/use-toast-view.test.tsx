import { describe, expect, it } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";
import { useToastView } from "./use-toast-view.tsx";

describe("useToastView", () => {
  it("出す前は null、show の後は描画済みのトーストを返す", () => {
    const { result } = renderHook(() => useToastView());
    expect(result.current.toast).toBeNull();

    act(() => {
      result.current.show("保存しました", "success");
    });
    render(result.current.toast);
    expect(screen.getByRole("status").textContent).toContain("保存しました");
  });

  it("失敗は role=alert、action はボタンになる", () => {
    const { result } = renderHook(() => useToastView());
    act(() => {
      result.current.show("失敗しました", "error", { label: "再試行", onClick: () => {} });
    });
    render(result.current.toast);
    expect(screen.getByRole("alert").textContent).toContain("失敗しました");
    expect(screen.getByRole("button", { name: "再試行" })).toBeTruthy();
  });
});
