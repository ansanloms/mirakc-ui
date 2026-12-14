import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Toast from "./Toast.tsx";

describe("Toast", () => {
  it("成功は role=status でメッセージを表示する", () => {
    render(<Toast message="保存しました" variant="success" />);
    const toast = screen.getByRole("status");
    expect(toast.textContent).toContain("保存しました");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("失敗は role=alert になる", () => {
    render(<Toast message="保存できませんでした" variant="error" />);
    expect(screen.getByRole("alert").textContent).toContain("保存できませんでした");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("leaving で退場アニメーションのクラスが付く", () => {
    const normal = render(<Toast message="ok" variant="success" />);
    const normalClass = normal.getByRole("status").className;
    normal.unmount();

    const leaving = render(<Toast message="ok" variant="success" leaving />);
    const leavingClass = leaving.getByRole("status").className;

    expect(leavingClass).not.toBe(normalClass);
    expect(leavingClass.length).toBeGreaterThan(normalClass.length);
  });

  it("action があればボタンを出し、押すと onClick が発火する", () => {
    const onClick = vi.fn();
    render(<Toast message="ng" variant="error" action={{ label: "再試行", onClick }} />);
    fireEvent.click(screen.getByRole("button", { name: "再試行" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("action が無ければボタンを出さない", () => {
    render(<Toast message="ok" variant="success" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
