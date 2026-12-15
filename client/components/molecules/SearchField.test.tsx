import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRef } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import SearchField, { SEARCH_DEBOUNCE_MS } from "./SearchField.tsx";

// 検索語は入力 → 間引き で URL に反映される。fake timer で確定のタイミングを制御する。
beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function setup(override: Partial<Parameters<typeof SearchField>[0]> = {}) {
  const onQueryChange = vi.fn();
  const view = render(
    <SearchField query="" onQueryChange={onQueryChange} label="番組を検索" {...override} />,
  );
  const input = screen.getByRole("searchbox", { name: "番組を検索" }) as HTMLInputElement;
  return { onQueryChange, input, ...view };
}

describe("SearchField", () => {
  it("検索語を初期値に入れ、label を aria-label と placeholder に使う", () => {
    const { input } = setup({ query: "ニュース" });
    expect(input.value).toBe("ニュース");
    expect(input.placeholder).toBe("番組を検索");
  });

  it("autoFocus を渡すとマウント時にフォーカスする", () => {
    const { input } = setup({ autoFocus: true });
    expect(document.activeElement).toBe(input);
  });

  it("autoFocus を渡さなければフォーカスしない", () => {
    const { input } = setup();
    expect(document.activeElement).not.toBe(input);
  });

  it("inputRef に入力欄が渡る", () => {
    const ref = createRef<HTMLInputElement>();
    const { input } = setup({ inputRef: ref });
    expect(ref.current).toBe(input);
  });

  it("非 IME の入力は間引いてから onQueryChange を呼ぶ", () => {
    const { onQueryChange, input } = setup();
    fireEvent.change(input, { target: { value: "news" } });
    expect(onQueryChange).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });
    expect(onQueryChange).toHaveBeenCalledTimes(1);
    expect(onQueryChange).toHaveBeenCalledWith("news");
  });

  it("連続した入力は最後の値だけを 1 回で渡す", () => {
    const { onQueryChange, input } = setup();
    fireEvent.change(input, { target: { value: "n" } });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 50);
    });
    fireEvent.change(input, { target: { value: "ne" } });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });
    expect(onQueryChange).toHaveBeenCalledTimes(1);
    expect(onQueryChange).toHaveBeenCalledWith("ne");
  });

  it("IME の変換中は onQueryChange を呼ばず、確定 (compositionend) ですぐ呼ぶ", () => {
    const { onQueryChange, input } = setup();
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: "にゅ" } });
    fireEvent.change(input, { target: { value: "ニュース" } });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });
    expect(onQueryChange).not.toHaveBeenCalled();
    expect(input.value).toBe("ニュース");
    fireEvent.compositionEnd(input, { target: { value: "ニュース" } });
    expect(onQueryChange).toHaveBeenCalledWith("ニュース");
  });

  it("変換を取り消して値が query のままなら、compositionend で onQueryChange を呼ばない", () => {
    const { onQueryChange, input } = setup({ query: "abc" });
    fireEvent.compositionStart(input);
    fireEvent.compositionEnd(input, { target: { value: "abc" } });
    expect(onQueryChange).not.toHaveBeenCalled();
  });

  it("IME の変換中に query が外から変わっても、入力欄を上書きしない", () => {
    const { input, rerender, onQueryChange } = setup({ query: "a" });
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: "にゅ" } });
    rerender(<SearchField query="z" onQueryChange={onQueryChange} label="番組を検索" />);
    expect(input.value).toBe("にゅ");
  });

  it("マウント直後は onQueryChange を呼ばない", () => {
    const { onQueryChange } = setup({ query: "ニュース" });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2);
    });
    expect(onQueryChange).not.toHaveBeenCalled();
  });

  it("外から query が変わったら、入力欄が追従する", () => {
    const { input, rerender, onQueryChange } = setup({ query: "a" });
    fireEvent.change(input, { target: { value: "b" } });
    rerender(<SearchField query="a2" onQueryChange={onQueryChange} label="番組を検索" />);
    expect(input.value).toBe("a2");
  });

  it("追従した後、間引き前の古い入力値を URL へ送らない", () => {
    const { input, rerender, onQueryChange } = setup({ query: "a" });
    // 入力して間引きの途中で、外から query が変わる (戻る)。
    fireEvent.change(input, { target: { value: "b" } });
    rerender(<SearchField query="a2" onQueryChange={onQueryChange} label="番組を検索" />);
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2);
    });
    expect(onQueryChange).not.toHaveBeenCalled();
    expect(input.value).toBe("a2");
  });

  it("送った値の後に外から変わっても、追従し、古い値を送り直さない", () => {
    const { input, rerender, onQueryChange } = setup({ query: "a" });
    fireEvent.change(input, { target: { value: "b" } });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });
    rerender(<SearchField query="b" onQueryChange={onQueryChange} label="番組を検索" />);
    rerender(<SearchField query="a" onQueryChange={onQueryChange} label="番組を検索" />);
    expect(input.value).toBe("a");
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2);
    });
    expect(onQueryChange).toHaveBeenCalledTimes(1);
    expect(onQueryChange).toHaveBeenCalledWith("b");
  });

  it("自分が送った値が戻ってきても、入力中の値を巻き戻さない", () => {
    const { input, rerender, onQueryChange } = setup({ query: "a" });
    fireEvent.change(input, { target: { value: "ab" } });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });
    expect(onQueryChange).toHaveBeenCalledWith("ab");
    fireEvent.change(input, { target: { value: "abc" } });
    rerender(<SearchField query="ab" onQueryChange={onQueryChange} label="番組を検索" />);
    expect(input.value).toBe("abc");
  });
});
