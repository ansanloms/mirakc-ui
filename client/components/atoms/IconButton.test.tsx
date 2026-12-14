import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import IconButton from "./IconButton.tsx";

describe("IconButton", () => {
  it("label を aria-label として設定し icon を描画する", () => {
    render(<IconButton icon="search" label="検索" />);
    const button = screen.getByRole("button", { name: "検索" });
    expect(button.tagName).toBe("BUTTON");
    expect(button.querySelector('[data-icon="search"]')).not.toBeNull();
  });

  it("クリックで onClick が発火する", () => {
    const onClick = vi.fn();
    render(<IconButton icon="x" label="閉じる" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("disabled では onClick が発火しない", () => {
    const onClick = vi.fn();
    render(<IconButton icon="x" label="閉じる" disabled onClick={onClick} />);
    const button = screen.getByRole("button", { name: "閉じる" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("variant の既定は plain で、line を指定できる", () => {
    const { rerender } = render(<IconButton icon="x" label="閉じる" />);
    expect(screen.getByRole("button").getAttribute("data-variant")).toBe("plain");
    rerender(<IconButton icon="x" label="閉じる" variant="line" />);
    expect(screen.getByRole("button").getAttribute("data-variant")).toBe("line");
  });

  it("danger を渡しても aria-label と動きは変わらず、属性として DOM に漏れない", () => {
    const onClick = vi.fn();
    render(<IconButton icon="trash-2" label="削除" danger onClick={onClick} />);
    const button = screen.getByRole("button", { name: "削除" });
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button.hasAttribute("danger")).toBe(false);
  });

  it("アイコンは 20px 固定で、type は button", () => {
    render(<IconButton icon="search" label="検索" />);
    const button = screen.getByRole("button", { name: "検索" });
    expect(button.getAttribute("type")).toBe("button");
    expect(button.querySelector('[data-icon="search"]')?.getAttribute("width")).toBe("20");
  });
});
