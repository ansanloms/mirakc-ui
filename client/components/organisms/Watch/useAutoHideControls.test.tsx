import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useAutoHideControls } from "./useAutoHideControls.ts";

const pe = <T extends Element>(pointerType: string) => ({ pointerType }) as ReactPointerEvent<T>;

describe("useAutoHideControls", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("revealControls で表示し、2600ms 後に隠してメニューも閉じる", () => {
    vi.useFakeTimers();
    const setMenuOpen = vi.fn();
    const { result } = renderHook(() => useAutoHideControls({ menuOpen: false, setMenuOpen }));
    expect(result.current.controlsVisible).toBe(false);

    act(() => result.current.revealControls());
    expect(result.current.controlsVisible).toBe(true);

    act(() => {
      vi.advanceTimersByTime(2599);
    });
    expect(result.current.controlsVisible).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.controlsVisible).toBe(false);
    expect(setMenuOpen).toHaveBeenCalledWith(false);
  });

  it("メニューを開いている間はタイマーを張らない", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useAutoHideControls({ menuOpen: true, setMenuOpen: () => {} }),
    );
    act(() => result.current.revealControls());
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(result.current.controlsVisible).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("マウスが controls の上にある間は張らず、出ると張り直す", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useAutoHideControls({ menuOpen: false, setMenuOpen: () => {} }),
    );
    act(() => result.current.revealControls());
    act(() => result.current.handleControlsPointerEnter(pe("mouse")));
    expect(vi.getTimerCount()).toBe(0);

    act(() => result.current.revealControls());
    expect(vi.getTimerCount()).toBe(0);

    act(() => result.current.handleControlsPointerLeave(pe("mouse")));
    expect(vi.getTimerCount()).toBe(1);
  });

  it("マウス以外のポインタでは enter / leave を無視する", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useAutoHideControls({ menuOpen: false, setMenuOpen: () => {} }),
    );
    act(() => result.current.revealControls());
    act(() => result.current.handleControlsPointerEnter(pe("touch")));
    expect(vi.getTimerCount()).toBe(1);
    act(() => result.current.handlePlayerPointerLeave(pe("touch")));
    expect(result.current.controlsVisible).toBe(true);
  });

  it("プレイヤーからマウスが出ると、すぐ隠してタイマーも止める", () => {
    vi.useFakeTimers();
    const setMenuOpen = vi.fn();
    const { result } = renderHook(() => useAutoHideControls({ menuOpen: false, setMenuOpen }));
    act(() => result.current.revealControls());
    act(() => result.current.handlePlayerPointerLeave(pe("mouse")));
    expect(result.current.controlsVisible).toBe(false);
    expect(setMenuOpen).toHaveBeenCalledWith(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("video のタップ (touch) は表示を反転し、タイマーは張らない", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useAutoHideControls({ menuOpen: false, setMenuOpen: () => {} }),
    );
    act(() => result.current.handleVideoPointerDown(pe("mouse")));
    expect(result.current.controlsVisible).toBe(false);
    act(() => result.current.handleVideoPointerDown(pe("touch")));
    expect(result.current.controlsVisible).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    act(() => result.current.handleVideoPointerDown(pe("touch")));
    expect(result.current.controlsVisible).toBe(false);
  });

  it("開いていたメニューを閉じると張り直し、アンマウントでタイマーを掃除する", () => {
    vi.useFakeTimers();
    const { result, rerender, unmount } = renderHook(
      ({ menuOpen }) => useAutoHideControls({ menuOpen, setMenuOpen: () => {} }),
      { initialProps: { menuOpen: false } },
    );
    act(() => result.current.revealControls());
    rerender({ menuOpen: true });
    expect(vi.getTimerCount()).toBe(0);
    rerender({ menuOpen: false });
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
