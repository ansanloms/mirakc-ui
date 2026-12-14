import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Panel from "./Panel.tsx";
import { t } from "../../locales/i18n.ts";

function setup(override: Partial<Parameters<typeof Panel>[0]> = {}) {
  const onClose = vi.fn();
  const props = {
    open: true,
    onClose,
    label: "詳細",
    modal: false,
    header: <span>頭</span>,
    children: <p>本体</p>,
    ...override,
  };
  const view = render(<Panel {...props} />);
  return { ...view, props, onClose };
}

/** 開く前にフォーカスのある要素 (番組のセル相当) を作る。 */
function focusTrigger() {
  const trigger = document.createElement("button");
  document.body.append(trigger);
  trigger.focus();
  return trigger;
}

describe("Panel (パネル)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("modal=false では aside に頭と本体を出す", () => {
    const { container } = setup();
    const aside = container.querySelector("aside");
    expect(aside?.getAttribute("aria-label")).toBe("詳細");
    expect(screen.getByText("頭")).toBeTruthy();
    expect(screen.getByText("本体")).toBeTruthy();
    expect(container.querySelector("dialog")).toBeNull();
  });

  it("open=false では描かない", () => {
    const { container } = setup({ open: false });
    expect(container.querySelector("aside")).toBeNull();
  });

  it("Esc で onClose を 1 回呼ぶ", () => {
    const { onClose } = setup();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("defaultPrevented の Esc は扱わない", () => {
    const { onClose } = setup();
    const event = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    event.preventDefault();
    document.dispatchEvent(event);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("開いている dialog の中にフォーカスがあるときの Esc は扱わない", () => {
    const { onClose } = setup();
    const other = document.createElement("dialog");
    other.setAttribute("open", "");
    const input = document.createElement("input");
    other.append(input);
    document.body.append(other);
    input.focus();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    other.remove();
  });

  it("閉じるボタンで onClose が呼ばれる", () => {
    const { onClose } = setup();
    fireEvent.click(screen.getByRole("button", { name: t("common.close") }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("開くとパネルへフォーカスが移り、focusKey が変わるたびに戻る", () => {
    const trigger = focusTrigger();
    const { container, rerender, props } = setup({ focusKey: 1 });
    const aside = container.querySelector("aside");
    expect(document.activeElement).toBe(aside);
    screen.getByRole("button", { name: t("common.close") }).focus();
    expect(document.activeElement).not.toBe(aside);
    rerender(<Panel {...props} focusKey={2} />);
    expect(document.activeElement).toBe(aside);
    trigger.remove();
  });

  it("body にフォーカスがある状態で開くとパネルへ移り、閉じても何も起きない", () => {
    (document.activeElement as HTMLElement | null)?.blur();
    const { container, rerender, props } = setup();
    expect(document.activeElement).toBe(container.querySelector("aside"));
    rerender(<Panel {...props} open={false} />);
    expect(document.activeElement).toBe(document.body);
  });

  it("閉じると、開く前にフォーカスのあった要素へ戻る", () => {
    const trigger = focusTrigger();
    const { rerender, props } = setup();
    expect(document.activeElement).not.toBe(trigger);
    rerender(<Panel {...props} open={false} />);
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it("unmount でも元の要素へ戻る", () => {
    const trigger = focusTrigger();
    const { unmount } = setup();
    unmount();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it("閉じる前に利用者が別の場所へフォーカスを移していたら奪わない", () => {
    const trigger = focusTrigger();
    const { rerender, props } = setup();
    const other = document.createElement("button");
    document.body.append(other);
    other.focus();
    rerender(<Panel {...props} open={false} />);
    expect(document.activeElement).toBe(other);
    other.remove();
    trigger.remove();
  });

  it("戻す先が文書から外れていたら戻さない", () => {
    const trigger = focusTrigger();
    const { rerender, props } = setup();
    trigger.remove();
    rerender(<Panel {...props} open={false} />);
    expect(document.activeElement).toBe(document.body);
  });

  it("A で開き、B にフォーカスを移してから focusKey を変えて閉じると B に戻る", () => {
    const first = focusTrigger();
    const { rerender, props } = setup({ focusKey: 1 });
    const second = document.createElement("button");
    document.body.append(second);
    second.focus();
    rerender(<Panel {...props} focusKey={2} />);
    rerender(<Panel {...props} focusKey={2} open={false} />);
    expect(document.activeElement).toBe(second);
    second.remove();
    first.remove();
  });

  it("StrictMode で開いてもパネルにフォーカスがあり、閉じると元の要素へ戻る", () => {
    const trigger = focusTrigger();
    const props = {
      open: true,
      onClose: vi.fn(),
      label: "詳細",
      modal: false,
      header: <span>頭</span>,
      children: <p>本体</p>,
    };
    const { container, rerender } = render(
      <StrictMode>
        <Panel {...props} />
      </StrictMode>,
    );
    expect(document.activeElement).toBe(container.querySelector("aside"));
    rerender(
      <StrictMode>
        <Panel {...props} open={false} />
      </StrictMode>,
    );
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it("メニューが文書にあり、フォーカスがその外にあるときの Esc では onClose を呼ばない", () => {
    const { onClose } = setup();
    const menu = document.createElement("div");
    menu.setAttribute("role", "menu");
    document.body.append(menu);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    menu.remove();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("onClose が変わっても keydown の監視を付け直さず、最新の onClose を呼ぶ", () => {
    const add = vi.spyOn(document, "addEventListener");
    const { rerender, props } = setup();
    const count = () => add.mock.calls.filter(([type]) => type === "keydown").length;
    const before = count();
    const next = vi.fn();
    rerender(<Panel {...props} onClose={next} />);
    expect(count()).toBe(before);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(next).toHaveBeenCalledTimes(1);
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("閉じた後は document の keydown を監視しない", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const { rerender, props, onClose } = setup();
    rerender(<Panel {...props} open={false} />);
    const added = add.mock.calls.filter(([type]) => type === "keydown");
    const removed = remove.mock.calls.filter(([type]) => type === "keydown");
    expect(added.length).toBeGreaterThan(0);
    expect(removed.length).toBe(added.length);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("unmount で document の keydown を外す", () => {
    const { unmount, onClose } = setup();
    unmount();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("Panel (シート)", () => {
  it("modal=true では dialog を開く", () => {
    const { container } = setup({ modal: true });
    const dialog = container.querySelector("dialog");
    expect(dialog?.open).toBe(true);
    expect(dialog?.getAttribute("aria-label")).toBe("詳細");
    expect(container.querySelector("aside")).toBeNull();
  });

  it("閉じるボタンで onClose が呼ばれる", () => {
    const { onClose } = setup({ modal: true });
    fireEvent.click(screen.getByRole("button", { name: t("common.close") }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("open=false にすると dialog を閉じる", () => {
    const { container, rerender, props } = setup({ modal: true });
    rerender(<Panel {...props} open={false} />);
    expect(container.querySelector("dialog")?.open).toBe(false);
  });
});
