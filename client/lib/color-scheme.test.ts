import { describe, expect, it } from "vitest";
import {
  applyColorScheme,
  getColorSchemeStorage,
  readColorScheme,
  writeColorScheme,
} from "./color-scheme.ts";

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
}

const throwing = {
  getItem: () => {
    throw new Error("unavailable");
  },
  setItem: () => {
    throw new Error("unavailable");
  },
  removeItem: () => {
    throw new Error("unavailable");
  },
};

describe("readColorScheme", () => {
  it("light・dark を読む", () => {
    expect(readColorScheme(memoryStorage({ "color-scheme": "light" }))).toBe("light");
    expect(readColorScheme(memoryStorage({ "color-scheme": "dark" }))).toBe("dark");
  });

  it("保存が無い・不正な値なら auto", () => {
    expect(readColorScheme(memoryStorage())).toBe("auto");
    expect(readColorScheme(memoryStorage({ "color-scheme": "sepia" }))).toBe("auto");
  });

  it("storage が使えなくても auto を返す", () => {
    expect(readColorScheme(throwing)).toBe("auto");
  });
});

describe("writeColorScheme", () => {
  it("light・dark は保存する", () => {
    const storage = memoryStorage();
    writeColorScheme(storage, "dark");
    expect(storage.map.get("color-scheme")).toBe("dark");
  });

  it("auto はキーを消す", () => {
    const storage = memoryStorage({ "color-scheme": "dark" });
    writeColorScheme(storage, "auto");
    expect(storage.map.has("color-scheme")).toBe(false);
  });

  it("storage が使えなくても落ちない", () => {
    expect(() => writeColorScheme(throwing, "light")).not.toThrow();
  });
});

describe("applyColorScheme", () => {
  it("light・dark は color-scheme を当てる", () => {
    const root = document.createElement("div");
    applyColorScheme(root, "dark");
    expect(root.style.colorScheme).toBe("dark");
  });

  it("auto は指定を外す", () => {
    const root = document.createElement("div");
    applyColorScheme(root, "light");
    applyColorScheme(root, "auto");
    expect(root.style.colorScheme).toBe("");
  });
});

describe("保存先が null", () => {
  it("読めば auto、書いても何も起きない", () => {
    expect(readColorScheme(null)).toBe("auto");
    expect(() => writeColorScheme(null, "dark")).not.toThrow();
  });
});

describe("getColorSchemeStorage", () => {
  it("localStorage を返す", () => {
    expect(getColorSchemeStorage()).toBe(localStorage);
  });
});
