/**
 * 実況連携設定 API (/api/live-comment-settings) のクライアント。
 *
 * このエンドポイントは mirakc ではなく mirakc-ui 自身の Hono が提供するため、
 * mirakc の OpenAPI から生成する $api (openapi-react-query) には含まれない。
 * 素の fetch を薄くラップする。型は server/lib/live-comment-settings.ts
 * (valibot スキーマ由来) を単一ソースとする。ただし LiveCommentMappingInput だけは
 * server/lib/schemas/live-comment-settings.ts の入力スキーマの v.InferInput で、
 * server の同名の型とは既定値つきのキーの必須/任意が違う (こちらは省略できる)。
 */
import type * as v from "valibot";
import type {
  LiveCommentAssignment,
  LiveCommentMapping,
} from "../../../server/lib/live-comment-settings.ts";
import type { liveCommentMappingInputSchema } from "../../../server/lib/schemas/live-comment-settings.ts";

/** 既定値つきのキー (assignments / enabled) は省略できる。 */
export type LiveCommentMappingInput = v.InferInput<typeof liveCommentMappingInputSchema>;

export type { LiveCommentAssignment, LiveCommentMapping };

const BASE_PATH = "/api/live-comment-settings";

async function ensureOk(res: Response): Promise<Response> {
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`live-comment-settings api failed: ${res.status}`);
  }
  return res;
}

/** 割り当て一覧を取得する。 */
export async function fetchLiveCommentMappings(
  fetchFn: typeof fetch = fetch,
): Promise<LiveCommentMapping[]> {
  const res = await ensureOk(await fetchFn(BASE_PATH));
  return await res.json();
}

/** 割り当てを追加する。 */
export async function addLiveCommentMapping(
  input: LiveCommentMappingInput,
  fetchFn: typeof fetch = fetch,
): Promise<LiveCommentMapping> {
  const res = await ensureOk(
    await fetchFn(BASE_PATH, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  return await res.json();
}

/** 割り当てを更新する (全項目上書き)。 */
export async function updateLiveCommentMapping(
  id: string,
  input: LiveCommentMappingInput,
  fetchFn: typeof fetch = fetch,
): Promise<LiveCommentMapping> {
  const res = await ensureOk(
    await fetchFn(`${BASE_PATH}/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  return await res.json();
}

/** 割り当てを削除する。 */
export async function removeLiveCommentMapping(
  id: string,
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const res = await ensureOk(
    await fetchFn(`${BASE_PATH}/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  );
  await res.body?.cancel();
}
