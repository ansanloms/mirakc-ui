import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useMediaQuery } from "./use-media-query.ts";

/** `matches` を後から変えられ、`change` を発火できる MediaQueryList の差し替え。 */
function fakeMatchMedia(initial: boolean) {
  const listeners = new Set<() => void>();
  const list = {
    matches: initial,
    addEventListener: vi.fn((_type: string, listener: () => void) => listeners.add(listener)),
    removeEventListener: vi.fn((_type: string, listener: () => void) => listeners.delete(listener)),
  };
  const matchMedia = vi.fn(() => list as unknown as MediaQueryList);
  return {
    list,
    listeners,
    matchMedia,
    set(matches: boolean) {
      list.matches = matches;
      listeners.forEach((listener) => listener());
    },
  };
}

describe("useMediaQuery", () => {
  it("一致していれば true", () => {
    const fake = fakeMatchMedia(true);
    const { result } = renderHook(() => useMediaQuery("(min-width: 60em)", fake.matchMedia));
    expect(result.current).toBe(true);
    expect(fake.matchMedia).toHaveBeenCalledWith("(min-width: 60em)");
  });

  it("一致していなければ false", () => {
    const fake = fakeMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery("(min-width: 60em)", fake.matchMedia));
    expect(result.current).toBe(false);
  });

  it("change で値が変わる", () => {
    const fake = fakeMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery("(min-width: 60em)", fake.matchMedia));
    act(() => fake.set(true));
    expect(result.current).toBe(true);
    act(() => fake.set(false));
    expect(result.current).toBe(false);
  });

  it("unmount で監視を外す", () => {
    const fake = fakeMatchMedia(false);
    const { unmount } = renderHook(() => useMediaQuery("(min-width: 60em)", fake.matchMedia));
    expect(fake.listeners.size).toBe(1);
    unmount();
    expect(fake.listeners.size).toBe(0);
    expect(fake.list.removeEventListener).toHaveBeenCalledTimes(1);
  });
});
