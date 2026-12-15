import type { components } from "./schema.d.ts";

type Schedule = components["schemas"]["WebRecordingSchedule"];

/**
 * 録画の履歴 (GET /recording/history) を mirakc-ui のプロキシ経由で取得する。
 *
 * mirakc に追加された endpoint で、生成済みの schema.d.ts には path が無い。そのため
 * `$api` ではなく素の fetch で呼び、型だけ生成済みの WebRecordingSchedule を使う。
 * endpoint を持たない古い mirakc は 404 を返すので、履歴は空として扱う。
 */
export async function fetchRecordingHistory(fetchFn: typeof fetch = fetch): Promise<Schedule[]> {
  const res = await fetchFn("/api/mirakc/recording/history");
  if (res.status === 404) {
    await res.body?.cancel();
    return [];
  }
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`recording history api failed: ${res.status}`);
  }
  const body: unknown = await res.json();
  if (!Array.isArray(body)) {
    throw new Error("recording history api returned a non-array body");
  }
  return body as Schedule[];
}
