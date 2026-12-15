import { StrictMode, createRef } from "react";
import type { RefObject } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { useModalDialog } from "./use-modal-dialog.ts";

function Host(props: {
  open: boolean;
  onClose: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
}) {
  const dialog = useModalDialog({
    open: props.open,
    onClose: props.onClose,
    initialFocusRef: props.initialFocusRef,
  });
  return (
    <dialog ref={dialog.ref} aria-label="d" {...dialog.handlers}>
      <button type="button">先頭</button>
      <button type="button" ref={props.initialFocusRef as RefObject<HTMLButtonElement | null>}>
        中
      </button>
    </dialog>
  );
}

describe("useModalDialog (unmount)", () => {
  it("開いたまま unmount すると close() が呼ばれ、onClose は呼ばれない", async () => {
    const onClose = vi.fn();
    const close = vi.spyOn(HTMLDialogElement.prototype, "close");
    const { unmount } = render(<Host open onClose={onClose} />);
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    unmount();
    expect(close).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onClose).not.toHaveBeenCalled();
    close.mockRestore();
  });

  it("StrictMode で包んでも、開いた状態で mount すると dialog が開いていて onClose は呼ばれない", async () => {
    const onClose = vi.fn();
    render(
      <StrictMode>
        <Host open onClose={onClose} />
      </StrictMode>,
    );
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(dialog.open).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("useModalDialog (initialFocusRef)", () => {
  it("開くと initialFocusRef の要素にフォーカスが当たる", () => {
    const ref = createRef<HTMLElement>();
    const { rerender } = render(<Host open={false} onClose={() => {}} initialFocusRef={ref} />);
    rerender(<Host open onClose={() => {}} initialFocusRef={ref} />);
    expect(document.activeElement).toBe(ref.current);
  });

  it("initialFocusRef が無くても開ける", () => {
    render(<Host open onClose={() => {}} />);
    expect((screen.getByRole("dialog") as HTMLDialogElement).open).toBe(true);
  });
});
