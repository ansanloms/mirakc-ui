/**
 * キーワード自動録画ルール API (/api/keyword-rules) のクライアント。
 *
 * このエンドポイントは mirakc ではなく mirakc-ui 自身の Hono が提供するため、
 * mirakc の OpenAPI から生成する $api (openapi-react-query) には含まれない。
 * 素の fetch を薄くラップする。型は server/lib/keyword-rules.ts (valibot
 * スキーマ由来) を単一ソースとする。ただし KeywordRuleInput だけは
 * server/lib/schemas/keyword-rules.ts の入力スキーマの v.InferInput で、
 * server の同名の型とは既定値つきのキーの必須/任意が違う (こちらは省略できる)。
 */
import type * as v from "valibot";
import type { KeywordRule } from "../../../server/lib/keyword-rules.ts";
import type { keywordRuleInputSchema } from "../../../server/lib/schemas/keyword-rules.ts";

/** 既定値つきのキー (channels / genres / enabled) は省略できる。 */
export type KeywordRuleInput = v.InferInput<typeof keywordRuleInputSchema>;

export type { KeywordRule };

const BASE_PATH = "/api/keyword-rules";

async function ensureOk(res: Response): Promise<Response> {
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`keyword-rules api failed: ${res.status}`);
  }
  return res;
}

/** ルール一覧を取得する。 */
export async function fetchKeywordRules(fetchFn: typeof fetch = fetch): Promise<KeywordRule[]> {
  const res = await ensureOk(await fetchFn(BASE_PATH));
  return await res.json();
}

/** ルールを追加する。 */
export async function addKeywordRule(
  input: KeywordRuleInput,
  fetchFn: typeof fetch = fetch,
): Promise<KeywordRule> {
  const res = await ensureOk(
    await fetchFn(BASE_PATH, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  return await res.json();
}

/** ルールを更新する (有効/停止トグル含む全項目上書き)。 */
export async function updateKeywordRule(
  id: string,
  input: KeywordRuleInput,
  fetchFn: typeof fetch = fetch,
): Promise<KeywordRule> {
  const res = await ensureOk(
    await fetchFn(`${BASE_PATH}/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  return await res.json();
}

/** ルールを削除する。 */
export async function removeKeywordRule(id: string, fetchFn: typeof fetch = fetch): Promise<void> {
  const res = await ensureOk(
    await fetchFn(`${BASE_PATH}/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  );
  await res.body?.cancel();
}
