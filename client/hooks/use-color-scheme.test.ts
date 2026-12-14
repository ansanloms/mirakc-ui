import { afterEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useColorScheme } from "./use-color-scheme.ts";

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
}

describe("useColorScheme", () => {
  it("保存済みの値で始まる", () => {
    const storage = memoryStorage({ "color-scheme": "dark" });
    const root = document.createElement("div");
    const { result } = renderHook(() => useColorScheme(storage, root));
    expect(result.current[0]).toBe("dark");
  });

  it("保存が無ければ auto で始まる", () => {
    const { result } = renderHook(() =>
      useColorScheme(memoryStorage(), document.createElement("div")),
    );
    expect(result.current[0]).toBe("auto");
  });

  it("setScheme で保存と適用を行う", () => {
    const storage = memoryStorage();
    const root = document.createElement("div");
    const { result } = renderHook(() => useColorScheme(storage, root));
    act(() => result.current[1]("light"));
    expect(result.current[0]).toBe("light");
    expect(storage.map.get("color-scheme")).toBe("light");
    expect(root.style.colorScheme).toBe("light");
  });

  it("auto に戻すとキーを消し、指定を外す", () => {
    const storage = memoryStorage({ "color-scheme": "dark" });
    const root = document.createElement("div");
    root.style.colorScheme = "dark";
    const { result } = renderHook(() => useColorScheme(storage, root));
    act(() => result.current[1]("auto"));
    expect(storage.map.has("color-scheme")).toBe(false);
    expect(root.style.colorScheme).toBe("");
  });

  it("開いた時点で保存値を適用する", () => {
    const storage = memoryStorage({ "color-scheme": "dark" });
    const root = document.createElement("div");
    renderHook(() => useColorScheme(storage, root));
    expect(root.style.colorScheme).toBe("dark");
  });

  it("保存が無ければ指定を外したまま", () => {
    const root = document.createElement("div");
    renderHook(() => useColorScheme(memoryStorage(), root));
    expect(root.style.colorScheme).toBe("");
  });

  describe("localStorage の参照が例外を投げる環境", () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

    afterEach(() => {
      if (original) {
        Object.defineProperty(globalThis, "localStorage", original);
      } else {
        // 自身の持ち物でなかった (継承していた) ときは、差し替えた定義を消して元に戻す。
        delete (globalThis as { localStorage?: unknown }).localStorage;
      }
    });

    it("hook が動き、切り替えると適用だけはされる", () => {
      Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("denied", "SecurityError");
        },
      });
      const root = document.createElement("div");
      const { result } = renderHook(() => useColorScheme(undefined, root));
      expect(result.current[0]).toBe("auto");
      act(() => result.current[1]("dark"));
      expect(result.current[0]).toBe("dark");
      expect(root.style.colorScheme).toBe("dark");
    });
  });
});
