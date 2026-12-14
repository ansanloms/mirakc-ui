/**
 * 実況連携設定 API (/api/live-comment-settings) のクライアント。
 *
 * このエンドポイントは mirakc ではなく mirakc-ui 自身の Hono が提供するため、
 * mirakc の OpenAPI から生成する $api (openapi-react-query) には含まれない。
 * Hono RPC (internal.ts) を薄くラップする。型は server の route から得る。
 * LiveCommentMappingInput は入力の型で、既定値つきのキー (assignments / enabled)
 * は省略できる。
 */
import type { InferRequestType, InferResponseType } from "hono/client";
import { internalApi } from "./internal.ts";

type Api = ReturnType<typeof internalApi>["live-comment-settings"];

export type LiveCommentMapping = InferResponseType<Api["$get"], 200>[number];

export type LiveCommentAssignment = LiveCommentMapping["assignments"][number];

/** 既定値つきのキー (assignments / enabled) は省略できる。 */
export type LiveCommentMappingInput = InferRequestType<Api["$post"]>["json"];

// 成功 (ok: true) の応答だけに型を絞る。失敗は throw。
async function ensureOk<R extends Response>(res: R): Promise<Extract<R, { ok: true }>> {
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`live-comment-settings api failed: ${res.status}`);
  }
  return res as Extract<R, { ok: true }>;
}

/** 割り当て一覧を取得する。 */
export async function fetchLiveCommentMappings(
  fetchFn?: typeof fetch,
): Promise<LiveCommentMapping[]> {
  const res = await ensureOk(await internalApi(fetchFn)["live-comment-settings"].$get());
  return await res.json();
}

/** 割り当てを追加する。 */
export async function addLiveCommentMapping(
  input: LiveCommentMappingInput,
  fetchFn?: typeof fetch,
): Promise<LiveCommentMapping> {
  const res = await ensureOk(
    await internalApi(fetchFn)["live-comment-settings"].$post({ json: input }),
  );
  return await res.json();
}

/** 割り当てを更新する (全項目上書き)。 */
export async function updateLiveCommentMapping(
  id: string,
  input: LiveCommentMappingInput,
  fetchFn?: typeof fetch,
): Promise<LiveCommentMapping> {
  const res = await ensureOk(
    await internalApi(fetchFn)["live-comment-settings"][":id"].$put({
      param: { id: encodeURIComponent(id) },
      json: input,
    }),
  );
  return await res.json();
}

/** 割り当てを削除する。 */
export async function removeLiveCommentMapping(id: string, fetchFn?: typeof fetch): Promise<void> {
  const res = await ensureOk(
    await internalApi(fetchFn)["live-comment-settings"][":id"].$delete({
      param: { id: encodeURIComponent(id) },
    }),
  );
  await res.body?.cancel();
}
