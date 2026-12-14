import { useCallback, useEffect, useState } from "react";
import {
  applyColorScheme,
  type ColorScheme,
  getColorSchemeStorage,
  readColorScheme,
  writeColorScheme,
} from "../lib/color-scheme.ts";

type ColorSchemeStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * 配色の選択。`setScheme` は保存と適用を行う。
 * 開いた時点で保存値を当て直す (別のタブでの変更を、切替の表示と揃える)。
 * `storage`・`root` は差し替えられる (テスト用。既定は `localStorage`・`document.documentElement`。
 * `localStorage` を読めない環境では保存先が null になり、適用だけが効く)。
 */
export function useColorScheme(
  storage: ColorSchemeStorage | null = getColorSchemeStorage(),
  root: HTMLElement = document.documentElement,
): [ColorScheme, (scheme: ColorScheme) => void] {
  const [scheme, setScheme] = useState<ColorScheme>(() => readColorScheme(storage));

  useEffect(() => {
    applyColorScheme(root, scheme);
  }, [root, scheme]);

  const update = useCallback(
    (next: ColorScheme) => {
      setScheme(next);
      writeColorScheme(storage, next);
      applyColorScheme(root, next);
    },
    [storage, root],
  );

  return [scheme, update];
}
