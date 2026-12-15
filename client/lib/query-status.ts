/** 画面の表示状態を決めるのに要る、クエリの最小の形。 */
type QueryState = {
  data: unknown;
  isError: boolean;
  isPending: boolean;
};

/** 失敗している query だけを再取得する。 */
export function refetchFailed(queries: { isError: boolean; refetch: () => unknown }[]): void {
  for (const query of queries) {
    if (query.isError) {
      void query.refetch();
    }
  }
}

export type PageStatus = "loading" | "error" | "ready";

/**
 * 複数のクエリから画面の表示状態を決める。
 *
 * - own: mirakc-ui 自身が持つ取得。データが無いまま失敗したときだけ error にする。
 *   データがあれば、裏の再取得が失敗しても ready のまま古いデータを出し続ける。
 * - upstream: mirakc 由来の取得。失敗しても error にせず、呼び出し側が空で扱う。
 *   取得中 (データ無し) の間だけ loading にする。
 */
export function resolvePageStatus(own: QueryState[], upstream: QueryState[] = []): PageStatus {
  if (own.some((query) => query.isError && query.data === undefined)) {
    return "error";
  }
  if ([...own, ...upstream].some((query) => query.isPending && query.data === undefined)) {
    return "loading";
  }
  return "ready";
}
