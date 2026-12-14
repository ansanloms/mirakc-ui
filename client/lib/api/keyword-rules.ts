/**
 * キーワード自動録画ルール API (/api/keyword-rules) のクライアント。
 *
 * このエンドポイントは mirakc ではなく mirakc-ui 自身の Hono が提供するため、
 * mirakc の OpenAPI から生成する $api (openapi-react-query) には含まれない。
 * Hono RPC (internal.ts) を薄くラップする。型は server の route から得る。
 * KeywordRuleInput は入力の型で、既定値つきのキー (channels / genres / enabled)
 * は省略できる。
 */
import type { InferRequestType, InferResponseType } from "hono/client";
import { internalApi } from "./internal.ts";

type Api = ReturnType<typeof internalApi>["keyword-rules"];

export type KeywordRule = InferResponseType<Api["$get"], 200>[number];

/** 既定値つきのキー (channels / genres / enabled) は省略できる。 */
export type KeywordRuleInput = InferRequestType<Api["$post"]>["json"];

// 成功 (ok: true) の応答だけに型を絞る。失敗は throw。
async function ensureOk<R extends Response>(res: R): Promise<Extract<R, { ok: true }>> {
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`keyword-rules api failed: ${res.status}`);
  }
  return res as Extract<R, { ok: true }>;
}

/** ルール一覧を取得する。 */
export async function fetchKeywordRules(fetchFn?: typeof fetch): Promise<KeywordRule[]> {
  const res = await ensureOk(await internalApi(fetchFn)["keyword-rules"].$get());
  return await res.json();
}

/** ルールを追加する。 */
export async function addKeywordRule(
  input: KeywordRuleInput,
  fetchFn?: typeof fetch,
): Promise<KeywordRule> {
  const res = await ensureOk(await internalApi(fetchFn)["keyword-rules"].$post({ json: input }));
  return await res.json();
}

/** ルールを更新する (有効/停止トグル含む全項目上書き)。 */
export async function updateKeywordRule(
  id: string,
  input: KeywordRuleInput,
  fetchFn?: typeof fetch,
): Promise<KeywordRule> {
  const res = await ensureOk(
    await internalApi(fetchFn)["keyword-rules"][":id"].$put({
      param: { id: encodeURIComponent(id) },
      json: input,
    }),
  );
  return await res.json();
}

/** ルールを削除する。 */
export async function removeKeywordRule(id: string, fetchFn?: typeof fetch): Promise<void> {
  const res = await ensureOk(
    await internalApi(fetchFn)["keyword-rules"][":id"].$delete({
      param: { id: encodeURIComponent(id) },
    }),
  );
  await res.body?.cancel();
}
