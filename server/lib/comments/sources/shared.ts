/** 取得元ソース間の共通部品。 */

import { setTimeout as sleep } from "node:timers/promises";

/** コメント / 視聴セッション WebSocket の構造的な最小インターフェイス (テスト差し替え用)。 */
export type CommentWebSocket = {
  onopen: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: (() => void) | null;
  onclose: (() => void) | null;
  send(data: string): void;
  close(): void;
};

/** signal の abort で早期解決する待機。 */
export const delay = (ms: number, signal: AbortSignal): Promise<void> =>
  sleep(ms, undefined, { signal }).catch(() => {});

/** 重複排除用 ID 集合。古いものから捨てて上限を保つ (Set は挿入順で列挙される)。 */
export function remember(seen: Set<string>, id: string): void {
  seen.add(id);
  if (seen.size <= 2_000) {
    return;
  }
  for (const value of seen) {
    seen.delete(value);
    if (seen.size <= 1_000) {
      break;
    }
  }
}

/** close の例外を握る。既に閉じている場合などは無視する。 */
export function closeQuietly(socket: { close(): void } | null | undefined): void {
  try {
    socket?.close();
  } catch {
    // 既に閉じている場合は無視
  }
}
