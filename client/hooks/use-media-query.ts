import { useCallback, useSyncExternalStore } from "react";

type MatchMedia = (query: string) => MediaQueryList;

/**
 * メディアクエリが一致しているか。`change` の監視は購読の間だけ付ける。
 * `matchMedia` は差し替えられる (テスト用。既定は `window.matchMedia`)。
 */
export function useMediaQuery(query: string, matchMedia?: MatchMedia): boolean {
  const match = (q: string) => (matchMedia ?? window.matchMedia.bind(window))(q);

  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = (matchMedia ?? window.matchMedia.bind(window))(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query, matchMedia],
  );

  return useSyncExternalStore(
    subscribe,
    () => match(query).matches,
    () => false,
  );
}
