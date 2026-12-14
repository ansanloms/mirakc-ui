import { createRef } from "react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Menu from "./Menu.tsx";

const options = [
  { value: "a", label: "A", caption: "補足" },
  { value: "b", label: "B" },
  { value: "c", label: "C" },
];

function setup(override: Partial<ComponentProps<typeof Menu>> = {}) {
  const anchorRef = createRef<HTMLButtonElement>();
  const props = {
    open: true,
    onClose: vi.fn(),
    label: "メニュー",
    options,
    value: "b",
    onSelect: vi.fn(),
    anchorRef,
    ...override,
  };
  const view = render(
    <div>
      <button type="button" ref={anchorRef}>
        anchor
        <span>inner</span>
      </button>
      <p>outside</p>
      <input aria-label="other" />
      <Menu {...props} />
    </div>,
  );
  return { ...view, props };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Menu", () => {
  it("open で menu と項目を出す", () => {
    setup();
    expect(screen.getByRole("menu", { name: "メニュー" })).toBeTruthy();
    expect(screen.getAllByRole("menuitemradio")).toHaveLength(3);
    expect(screen.getByText("補足")).toBeTruthy();
  });

  it("open=false では何も描かない", () => {
    setup({ open: false });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.queryAllByRole("menuitemradio")).toHaveLength(0);
  });

  it("選択中の項目だけ aria-checked=true で、チェックを出す", () => {
    setup();
    const radios = screen.getAllByRole("menuitemradio");
    expect(radios.map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
    expect(radios[1].querySelector("svg")).not.toBeNull();
    expect(radios[0].querySelector("svg")).toBeNull();
  });

  it("開くと選択中の項目にフォーカスが移る", () => {
    setup();
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "B" }));
  });

  it("項目を選ぶと onSelect が値つきで呼ばれる", () => {
    const { props } = setup();
    fireEvent.click(screen.getByRole("menuitemradio", { name: /C/ }));
    expect(props.onSelect).toHaveBeenCalledWith("c");
    expect(document.activeElement).toBe(props.anchorRef.current);
  });

  it("Esc で onClose が呼ばれ、押した部品にフォーカスが戻る", () => {
    const { props } = setup();
    fireEvent.keyDown(screen.getByRole("menuitemradio", { name: "B" }), { key: "Escape" });
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(props.anchorRef.current);
  });

  it("フォーカスが anchor にあるときの Esc で閉じる", () => {
    const { props } = setup();
    props.anchorRef.current?.focus();
    fireEvent.keyDown(props.anchorRef.current as HTMLElement, { key: "Escape" });
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(props.anchorRef.current);
  });

  it("フォーカスが body にあるときの Esc で閉じる", () => {
    const { props } = setup();
    (document.activeElement as HTMLElement).blur();
    expect(document.activeElement).toBe(document.body);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(props.anchorRef.current);
  });

  it("フォーカスがメニューでも anchor でもない入力欄にあるときの Esc では閉じない", () => {
    const { props } = setup();
    const input = screen.getByLabelText("other");
    vi.spyOn(document, "activeElement", "get").mockReturnValue(input);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("defaultPrevented の Esc では閉じない", () => {
    const { props } = setup();
    const outside = screen.getByText("outside");
    outside.addEventListener("keydown", (e) => e.preventDefault());
    fireEvent.keyDown(outside, { key: "Escape" });
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("幕の click で閉じ、押した部品にフォーカスが戻る", () => {
    const { props, container } = setup();
    fireEvent.click(container.querySelector('[aria-hidden="true"]') as HTMLElement);
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(props.anchorRef.current);
  });

  it("外側の pointerdown の後に外の要素への focusout が続いても onClose は 1 回", () => {
    const { props } = setup();
    fireEvent.pointerDown(screen.getByLabelText("other"));
    fireEvent.blur(screen.getByRole("menuitemradio", { name: "B" }), {
      relatedTarget: screen.getByLabelText("other"),
    });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("value が一致する項目が無ければ先頭の項目が tabIndex=0", () => {
    setup({ value: "none" });
    const radios = screen.getAllByRole("menuitemradio");
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
  });

  it("幕の pointerdown では onClose を呼ばず、click で呼ぶ", () => {
    const { props, container } = setup();
    const scrim = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    fireEvent.pointerDown(scrim);
    expect(props.onClose).not.toHaveBeenCalled();
    fireEvent.click(scrim);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("フォーカスがメニューと anchorRef の外へ出ると onClose を呼ぶ", () => {
    const { props } = setup();
    const item = screen.getByRole("menuitemradio", { name: "B" });
    fireEvent.blur(item, { relatedTarget: screen.getByText("outside") });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("フォーカスの移り先がメニュー内・anchorRef・null のときは onClose を呼ばない", () => {
    const { props } = setup();
    const item = screen.getByRole("menuitemradio", { name: "B" });
    fireEvent.blur(item, { relatedTarget: screen.getByRole("menuitemradio", { name: "C" }) });
    fireEvent.blur(item, { relatedTarget: props.anchorRef.current });
    fireEvent.blur(item, { relatedTarget: null });
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("項目を選ぶ・Esc で閉じるとき、onClose は二重に呼ばれない", () => {
    const { props } = setup();
    fireEvent.keyDown(screen.getByRole("menuitemradio", { name: "B" }), { key: "Escape" });
    expect(props.onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("menuitemradio", { name: "C" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("Home で先頭、End で末尾の項目へ移る", () => {
    setup();
    const menu = screen.getByRole("menu");
    fireEvent.keyDown(menu, { key: "End" });
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "C" }));
    fireEvent.keyDown(menu, { key: "Home" });
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "A 補足" }));
  });

  it("外側の pointerdown で onClose が呼ばれる", () => {
    const { props } = setup();
    fireEvent.pointerDown(screen.getByText("outside"));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("anchorRef の中と、メニューの中の pointerdown では onClose を呼ばない", () => {
    const { props } = setup();
    fireEvent.pointerDown(screen.getByText("inner"));
    fireEvent.pointerDown(screen.getByRole("menuitemradio", { name: "A 補足" }));
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("上下の矢印で項目を移り、端では止まる", () => {
    setup();
    const group = screen.getByRole("menu");
    fireEvent.keyDown(group, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "C" }));
    fireEvent.keyDown(group, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "C" }));
    fireEvent.keyDown(group, { key: "ArrowUp" });
    fireEvent.keyDown(group, { key: "ArrowUp" });
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "A 補足" }));
    fireEvent.keyDown(group, { key: "ArrowUp" });
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "A 補足" }));
  });

  it("閉じると pointerdown の監視を外し、閉じている間は onClose を呼ばない", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const onClose = vi.fn();
    const anchorRef = createRef<HTMLButtonElement>();
    const base = { onClose, label: "m", options, value: "a", onSelect: () => {}, anchorRef };
    const { rerender } = render(<Menu {...base} open />);
    const added = add.mock.calls
      .map(([type]) => type)
      .filter((t) => t === "pointerdown" || t === "keydown");
    expect(added.sort()).toEqual(["keydown", "pointerdown"]);
    rerender(<Menu {...base} open={false} />);
    const removed = remove.mock.calls.map(([type]) => type);
    expect(removed).toContain("pointerdown");
    expect(removed).toContain("keydown");
    fireEvent.pointerDown(document.body);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });
});
