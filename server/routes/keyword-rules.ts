import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import {
  type KeywordRule,
  type KeywordRuleInput,
  refineKeywordRuleInput,
} from "../lib/keyword-rules.ts";
import {
  requestPostKeywordRulesSchema,
  requestPutKeywordRulesIdSchema,
  responseGetKeywordRulesSchema,
  responsePostKeywordRulesSchema,
  responsePutKeywordRulesIdSchema,
} from "../lib/schemas/keyword-rules.ts";
import {
  keywordRuleExample,
  keywordRuleInputExample,
  stoppedKeywordRuleExample,
} from "../examples/keyword-rules.ts";
import { body, empty, errorResponse, idParam, json } from "./responses.ts";
import type { ResponsesOf } from "./response.ts";
import { requireJsonBody, validateJson } from "./validate.ts";

/**
 * ルートが必要とするストア操作。KeywordRuleStore (SQLite) のサブセット
 * (テストでフェイクに差し替えられるよう構造的に定義する)。
 */
export type KeywordRuleStoreLike = {
  list(): Promise<KeywordRule[]>;
  add(input: KeywordRuleInput): Promise<KeywordRule>;
  update(id: string, input: KeywordRuleInput): Promise<KeywordRule | null>;
  remove(id: string): Promise<boolean>;
};

export type KeywordRulesHooks = {
  /**
   * ルールの登録・更新の成功時に呼ばれる (録画ジョブの再実行トリガ等)。
   * 削除では呼ばない — 登録済み予約の取り消しはしない仕様のため、
   * ルールが減っても再実行で新たに予約されるものは無い。
   */
  onChanged?: () => void;
};

const tags = ["keyword-rules"];
const invalidExample = "keyword must be a non-empty string";
const notFound = errorResponse("対象のルールが存在しない場合。", "rule not found");

const getResponses = {
  200: json("処理成功時。", responseGetKeywordRulesSchema, {
    succeeded: [keywordRuleExample, stoppedKeywordRuleExample],
  }),
};
const postResponses = {
  201: json("登録成功時。採番後のルールを返す。", responsePostKeywordRulesSchema, {
    succeeded: keywordRuleExample,
  }),
  400: errorResponse("入力が不正な場合。", invalidExample),
};
const putResponses = {
  200: json("更新成功時。更新後のルールを返す。", responsePutKeywordRulesIdSchema, {
    succeeded: keywordRuleExample,
  }),
  400: errorResponse("入力が不正な場合。", invalidExample),
  404: notFound,
};
const deleteResponses = {
  204: empty("削除成功時。レスポンスボディは持たない。"),
  404: notFound,
};

/**
 * キーワード自動録画ルールの CRUD API。`/api/keyword-rules` にマウントする。
 *
 * - GET    /     ルール一覧
 * - POST   /     ルール追加 (body: KeywordRuleInput)
 * - PUT    /:id  ルール更新 (有効/停止トグル含む全項目上書き)
 * - DELETE /:id  ルール削除
 */
// 戻り値の型は書かない。`: Hono` と書くと AppType の route 型が空になる。
export function createKeywordRulesRoutes(
  store: KeywordRuleStoreLike,
  hooks: KeywordRulesHooks = {},
) {
  return new Hono()
    .get(
      "/",
      describeRoute({
        operationId: "getApiKeywordRules",
        summary: "キーワード録画ルール一覧の取得。",
        description:
          "登録済みのキーワード自動録画ルールを一覧で取得する。\n\n有効と停止の両方を含み、登録日時の昇順で返す。",
        tags,
        responses: getResponses,
      }),
      async (c): Promise<ResponsesOf<typeof getResponses>> => c.json(await store.list(), 200),
    )
    .post(
      "/",
      requireJsonBody,
      validateJson(requestPostKeywordRulesSchema),
      describeRoute({
        operationId: "postApiKeywordRules",
        summary: "キーワード録画ルールの登録。",
        description:
          "キーワード自動録画ルールを登録する。\n\n登録に成功すると `id` と `createdAt` を採番し、自動予約ジョブの再実行を予約する。",
        tags,
        requestBody: body(requestPostKeywordRulesSchema, "登録するルール。", {
          normal: keywordRuleInputExample,
        }),
        responses: postResponses,
      }),
      async (c): Promise<ResponsesOf<typeof postResponses>> => {
        const refined = refineKeywordRuleInput(c.req.valid("json"));
        if (!refined.ok) {
          return c.json({ error: refined.error }, 400);
        }
        const rule = await store.add(refined.input);
        hooks.onChanged?.();
        return c.json(rule, 201);
      },
    )
    .put(
      "/:id",
      requireJsonBody,
      validateJson(requestPutKeywordRulesIdSchema),
      describeRoute({
        operationId: "putApiKeywordRulesId",
        summary: "キーワード録画ルールの更新。",
        description:
          "キーワード自動録画ルールを更新する。\n\n有効と停止のトグルを含め、全項目を入力で上書きする。更新に成功すると自動予約ジョブの再実行を予約する。",
        tags,
        parameters: [idParam("ルールの識別子。")],
        requestBody: body(
          requestPutKeywordRulesIdSchema,
          "上書きするルール。全項目を置き換える。",
          {
            normal: keywordRuleInputExample,
          },
        ),
        responses: putResponses,
      }),
      async (c): Promise<ResponsesOf<typeof putResponses>> => {
        const refined = refineKeywordRuleInput(c.req.valid("json"));
        if (!refined.ok) {
          return c.json({ error: refined.error }, 400);
        }
        const updated = await store.update(c.req.param("id"), refined.input);
        if (updated === null) {
          return c.json({ error: "rule not found" }, 404);
        }
        hooks.onChanged?.();
        return c.json(updated, 200);
      },
    )
    .delete(
      "/:id",
      describeRoute({
        operationId: "deleteApiKeywordRulesId",
        summary: "キーワード録画ルールの削除。",
        description:
          "キーワード自動録画ルールを削除する。\n\n登録済みの予約は取り消さない。削除では自動予約ジョブの再実行を予約しない。",
        tags,
        parameters: [idParam("ルールの識別子。")],
        responses: deleteResponses,
      }),
      async (c): Promise<ResponsesOf<typeof deleteResponses>> => {
        const removed = await store.remove(c.req.param("id"));
        if (!removed) {
          return c.json({ error: "rule not found" }, 404);
        }
        return c.body(null, 204);
      },
    );
}
