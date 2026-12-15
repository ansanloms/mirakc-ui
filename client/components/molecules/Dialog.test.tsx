import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import Dialog from "./Dialog.tsx";

describe("Dialog", () => {
  it("題・本体・足を出す", () => {
    render(
      <Dialog open title="題" onClose={() => {}} footer={<button type="button">保存</button>}>
        <p>本体</p>
      </Dialog>,
    );
    expect(screen.getByRole("heading", { name: "題" })).toBeTruthy();
    expect(screen.getByText("本体")).toBeTruthy();
    expect(screen.getByRole("button", { name: "保存" })).toBeTruthy();
  });

  it("dialog の名前を題にする", () => {
    render(
      <Dialog open title="題" onClose={() => {}}>
        <p>本体</p>
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "題" })).toBeTruthy();
  });

  it("footer が無ければ足を出さない", () => {
    const { container } = render(
      <Dialog open title="題" onClose={() => {}}>
        <p>本体</p>
      </Dialog>,
    );
    expect(container.querySelector("footer")).toBeNull();
  });

  it("open=true で開き、false にすると閉じる", () => {
    const { rerender } = render(
      <Dialog open title="題" onClose={() => {}}>
        <p>本体</p>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    rerender(
      <Dialog open={false} title="題" onClose={() => {}}>
        <p>本体</p>
      </Dialog>,
    );
    expect(dialog.open).toBe(false);
  });

  it("閉じている間だけ inert で、開き直すと外れて開く", () => {
    const { rerender } = render(
      <Dialog open title="題" onClose={() => {}}>
        <p>本体</p>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    expect(dialog.hasAttribute("inert")).toBe(false);
    rerender(
      <Dialog open={false} title="題" onClose={() => {}}>
        <p>本体</p>
      </Dialog>,
    );
    expect(dialog.hasAttribute("inert")).toBe(true);
    rerender(
      <Dialog open title="題" onClose={() => {}}>
        <p>本体</p>
      </Dialog>,
    );
    expect(dialog.hasAttribute("inert")).toBe(false);
    expect(dialog.open).toBe(true);
  });

  it("閉じるボタンで onClose が 1 回呼ばれる", () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="題" onClose={onClose}>
        <p>本体</p>
      </Dialog>,
    );
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("open を true から false にしても onClose は呼ばれない", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Dialog open title="題" onClose={onClose}>
        <p>本体</p>
      </Dialog>,
    );
    rerender(
      <Dialog open={false} title="題" onClose={onClose}>
        <p>本体</p>
      </Dialog>,
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it("Esc (cancel) で onClose を 1 回呼び、ブラウザの閉じる動作は止める", () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="題" onClose={onClose}>
        <p>本体</p>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog");
    const event = new Event("cancel", { bubbles: false, cancelable: true });
    fireEvent(dialog, event);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it("幕 (dialog 自身) のクリックで onClose、中身のクリックでは呼ばない", () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="題" onClose={onClose}>
        <p>本体</p>
      </Dialog>,
    );
    fireEvent.pointerDown(screen.getByText("本体"));
    fireEvent.click(screen.getByText("本体"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByRole("dialog"));
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("中身で押し始めて dialog で離しても onClose を呼ばない", () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="題" onClose={onClose}>
        <p>本体</p>
      </Dialog>,
    );
    fireEvent.pointerDown(screen.getByText("本体"));
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("dismissible=false で close が来ても onClose を呼ばず、dialog は開いたまま", () => {
    const onClose = vi.fn();
    render(
      <Dialog open dismissible={false} title="題" onClose={onClose}>
        <p>本体</p>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    dialog.close();
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.hasAttribute("open")).toBe(true);
  });

  it("既定では close で onClose を 1 回呼び、親が open のままでも開き直さない", async () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="題" onClose={onClose}>
        <p>本体</p>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    dialog.close();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog.hasAttribute("open")).toBe(false);
  });

  it("dismissible=false で Esc・幕のクリック・閉じるボタンは onClose を呼ばない", () => {
    const onClose = vi.fn();
    render(
      <Dialog open dismissible={false} title="題" onClose={onClose}>
        <p>本体</p>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog");
    const event = new Event("cancel", { bubbles: false, cancelable: true });
    fireEvent(dialog, event);
    expect(event.defaultPrevented).toBe(true);
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    const close = screen.getByRole("button", { name: "閉じる" }) as HTMLButtonElement;
    expect(close.disabled).toBe(true);
    fireEvent.click(close);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("ブラウザが親の指示なしに閉じたら onClose を呼ぶ", () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="題" onClose={onClose}>
        <p>本体</p>
      </Dialog>,
    );
    (screen.getByRole("dialog") as HTMLDialogElement).close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("form を渡すと <form> で包み、足のボタンで送信できる", () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const { container } = render(
      <Dialog
        open
        title="題"
        onClose={() => {}}
        form={{ onSubmit }}
        footer={<button type="submit">保存</button>}
      >
        <p>本体</p>
      </Dialog>,
    );
    expect(container.querySelector("form")).not.toBeNull();
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(
      container.querySelector("form")?.contains(screen.getByRole("button", { name: "保存" })),
    ).toBe(true);
  });

  it("form が無ければ <form> を出さない", () => {
    const { container } = render(
      <Dialog open title="題" onClose={() => {}}>
        <p>本体</p>
      </Dialog>,
    );
    expect(container.querySelector("form")).toBeNull();
  });

  describe("onClosed", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    const moving = () => false;
    const make = (open: boolean, onClosed: () => void, skipMotion = moving) => (
      <Dialog open={open} title="題" onClose={() => {}} onClosed={onClosed} skipMotion={skipMotion}>
        <p>本体</p>
      </Dialog>
    );

    it("動かす環境では、dialog 自身の transitionend で 1 回呼ぶ", () => {
      const onClosed = vi.fn();
      const { rerender } = render(make(true, onClosed));
      const dialog = screen.getByRole("dialog", { hidden: true });
      rerender(make(false, onClosed));
      expect(onClosed).not.toHaveBeenCalled();
      fireEvent.transitionEnd(screen.getByText("本体"));
      expect(onClosed).not.toHaveBeenCalled();
      fireEvent.transitionEnd(dialog);
      expect(onClosed).toHaveBeenCalledTimes(1);
    });

    it("transitionend が来なければ、タイマーで 1 回呼ぶ", () => {
      vi.useFakeTimers();
      const onClosed = vi.fn();
      const { rerender } = render(make(true, onClosed));
      rerender(make(false, onClosed));
      act(() => vi.advanceTimersByTime(100));
      expect(onClosed).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(200));
      expect(onClosed).toHaveBeenCalledTimes(1);
    });

    it("transitionend とタイマーの両方が来ても 1 回", () => {
      vi.useFakeTimers();
      const onClosed = vi.fn();
      const { rerender } = render(make(true, onClosed));
      const dialog = screen.getByRole("dialog", { hidden: true });
      rerender(make(false, onClosed));
      fireEvent.transitionEnd(dialog);
      act(() => vi.advanceTimersByTime(1000));
      fireEvent.transitionEnd(dialog);
      expect(onClosed).toHaveBeenCalledTimes(1);
    });

    it("動かさない環境では、閉じた直後に呼ぶ", () => {
      const onClosed = vi.fn();
      const { rerender } = render(make(true, onClosed, () => true));
      expect(onClosed).not.toHaveBeenCalled();
      rerender(make(false, onClosed, () => true));
      expect(onClosed).toHaveBeenCalledTimes(1);
    });

    it("最初から閉じていても呼ばない", () => {
      vi.useFakeTimers();
      const onClosed = vi.fn();
      render(make(false, onClosed, () => true));
      render(make(false, onClosed));
      act(() => vi.advanceTimersByTime(1000));
      expect(onClosed).not.toHaveBeenCalled();
    });

    it("閉じる途中で開き直すと呼ばない", () => {
      vi.useFakeTimers();
      const onClosed = vi.fn();
      const { rerender } = render(make(true, onClosed));
      const dialog = screen.getByRole("dialog", { hidden: true });
      rerender(make(false, onClosed));
      rerender(make(true, onClosed));
      fireEvent.transitionEnd(dialog);
      act(() => vi.advanceTimersByTime(1000));
      expect(onClosed).not.toHaveBeenCalled();
    });

    it("閉じる途中で unmount すると呼ばない", () => {
      vi.useFakeTimers();
      const onClosed = vi.fn();
      const { rerender, unmount } = render(make(true, onClosed));
      rerender(make(false, onClosed));
      unmount();
      act(() => vi.advanceTimersByTime(1000));
      expect(onClosed).not.toHaveBeenCalled();
    });
  });
});
