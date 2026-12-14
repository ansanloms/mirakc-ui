export type ColorScheme = "auto" | "light" | "dark";

const STORAGE_KEY = "color-scheme";

/**
 * 配色の保存先 (`localStorage`)。参照自体が例外を投げる環境 (Cookie の全ブロック、sandbox の iframe 等)
 * では null。
 */
export function getColorSchemeStorage(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

/** 保存済みの配色を読む。保存が無い・読めない (保存先が null を含む) 場合は "auto"。 */
export function readColorScheme(storage: Pick<Storage, "getItem"> | null): ColorScheme {
  try {
    const stored = storage?.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      return stored;
    }
  } catch {
    // localStorage が使えない環境
  }
  return "auto";
}

/** 配色を保存する。"auto" はキーを消す。保存先が null なら何もしない。 */
export function writeColorScheme(
  storage: Pick<Storage, "setItem" | "removeItem"> | null,
  scheme: ColorScheme,
) {
  if (storage === null) {
    return;
  }
  try {
    if (scheme === "auto") {
      storage.removeItem(STORAGE_KEY);
    } else {
      storage.setItem(STORAGE_KEY, scheme);
    }
  } catch {
    // localStorage が使えない環境
  }
}

/** 配色を root 要素に当てる。"auto" は指定を外し、OS の設定に従う。 */
export function applyColorScheme(root: HTMLElement, scheme: ColorScheme) {
  if (scheme === "auto") {
    root.style.removeProperty("color-scheme");
  } else {
    root.style.colorScheme = scheme;
  }
}
