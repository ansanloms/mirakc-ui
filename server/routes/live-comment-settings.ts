import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import {
  type LiveCommentMapping,
  type LiveCommentMappingInput,
  refineLiveCommentMappingInput,
} from "../lib/live-comment-settings.ts";
import {
  requestPostLiveCommentSettingsSchema,
  requestPutLiveCommentSettingsIdSchema,
  responseGetLiveCommentSettingsSchema,
  responsePostLiveCommentSettingsSchema,
  responsePutLiveCommentSettingsIdSchema,
} from "../lib/schemas/live-comment-settings.ts";
import {
  liveCommentMappingExample,
  liveCommentMappingInputExample,
} from "../examples/live-comment-settings.ts";
import { body, empty, errorResponse, idParam, json } from "./responses.ts";
import type { ResponsesOf } from "./response.ts";
import { requireJsonBody, validateJson } from "./validate.ts";

/**
 * ルートが必要とするストア操作。LiveCommentMappingStore (SQLite) のサブセット
 * (テストでフェイクに差し替えられるよう構造的に定義する)。
 */
export type LiveCommentMappingStoreLike = {
  list(): Promise<LiveCommentMapping[]>;
  add(input: LiveCommentMappingInput): Promise<LiveCommentMapping>;
  update(id: string, input: LiveCommentMappingInput): Promise<LiveCommentMapping | null>;
  remove(id: string): Promise<boolean>;
};

const tags = ["live-comment-settings"];
const invalidExample = "invalid channel id for nx-jikkyo: ch2646436";
const notFound = errorResponse("対象の割り当てが存在しない場合。", "mapping not found");

const getResponses = {
  200: json("処理成功時。", responseGetLiveCommentSettingsSchema, {
    succeeded: [liveCommentMappingExample],
  }),
};
const postResponses = {
  201: json("登録成功時。採番後の割り当てを返す。", responsePostLiveCommentSettingsSchema, {
    succeeded: liveCommentMappingExample,
  }),
  400: errorResponse("入力が不正な場合。", invalidExample),
};
const putResponses = {
  200: json("更新成功時。更新後の割り当てを返す。", responsePutLiveCommentSettingsIdSchema, {
    succeeded: liveCommentMappingExample,
  }),
  400: errorResponse("入力が不正な場合。", invalidExample),
  404: notFound,
};
const deleteResponses = {
  204: empty("削除成功時。レスポンスボディは持たない。"),
  404: notFound,
};

/**
 * 実況連携設定の CRUD API。`/api/live-comment-settings` にマウントする。
 *
 * - GET    /     割り当て一覧
 * - POST   /     割り当て追加 (body: LiveCommentMappingInput)
 * - PUT    /:id  割り当て更新 (全項目上書き)
 * - DELETE /:id  割り当て削除
 *
 * 同一 channel の重複は許す (keyword-rules と同じ素の CRUD)。1 チャンネルに複数
 * エントリが並んでも、コメント解決側で取得元・ID を uniq する想定。
 */
// 戻り値の型は書かない。`: Hono` と書くと AppType の route 型が空になる。
export function createLiveCommentSettingsRoutes(store: LiveCommentMappingStoreLike) {
  return new Hono()
    .get(
      "/",
      describeRoute({
        operationId: "getApiLiveCommentSettings",
        summary: "実況コメント割り当て一覧の取得。",
        description:
          "登録済みの実況コメント割り当ての一覧を取得する。\n\nチャンネルごとに、取得元 (ニコニコ実況/NX-Jikkyo) と実況チャンネル ID の割り当てを返す。",
        tags,
        responses: getResponses,
      }),
      async (c): Promise<ResponsesOf<typeof getResponses>> => c.json(await store.list(), 200),
    )
    .post(
      "/",
      requireJsonBody,
      validateJson(requestPostLiveCommentSettingsSchema),
      describeRoute({
        operationId: "postApiLiveCommentSettings",
        summary: "実況コメント割り当ての登録。",
        description:
          "実況コメントのチャンネル割り当てを登録する。\n\n有効な割り当ては実況チャンネル ID の形式を検証する。同じチャンネルの割り当てを複数登録できる。その場合は取得元ごとに、有効な割り当てのうち一覧 (作成日時の新しい順) で最初のものを使う。",
        tags,
        requestBody: body(requestPostLiveCommentSettingsSchema, "登録する割り当て。", {
          normal: liveCommentMappingInputExample,
        }),
        responses: postResponses,
      }),
      async (c): Promise<ResponsesOf<typeof postResponses>> => {
        const refined = refineLiveCommentMappingInput(c.req.valid("json"));
        if (!refined.ok) {
          return c.json({ error: refined.error }, 400);
        }
        const mapping = await store.add(refined.input);
        return c.json(mapping, 201);
      },
    )
    .put(
      "/:id",
      requireJsonBody,
      validateJson(requestPutLiveCommentSettingsIdSchema),
      describeRoute({
        operationId: "putApiLiveCommentSettingsId",
        summary: "実況コメント割り当ての更新。",
        description:
          "実況コメントのチャンネル割り当てを更新する。\n\n全項目を入力で上書きする。有効な割り当ては実況チャンネル ID の形式を検証する。",
        tags,
        parameters: [idParam("割り当ての識別子。")],
        requestBody: body(
          requestPutLiveCommentSettingsIdSchema,
          "上書きする割り当て。全項目を置き換える。",
          { normal: liveCommentMappingInputExample },
        ),
        responses: putResponses,
      }),
      async (c): Promise<ResponsesOf<typeof putResponses>> => {
        const refined = refineLiveCommentMappingInput(c.req.valid("json"));
        if (!refined.ok) {
          return c.json({ error: refined.error }, 400);
        }
        const updated = await store.update(c.req.param("id"), refined.input);
        if (updated === null) {
          return c.json({ error: "mapping not found" }, 404);
        }
        return c.json(updated, 200);
      },
    )
    .delete(
      "/:id",
      describeRoute({
        operationId: "deleteApiLiveCommentSettingsId",
        summary: "実況コメント割り当ての削除。",
        description: "実況コメントのチャンネル割り当てを削除する。",
        tags,
        parameters: [idParam("割り当ての識別子。")],
        responses: deleteResponses,
      }),
      async (c): Promise<ResponsesOf<typeof deleteResponses>> => {
        const removed = await store.remove(c.req.param("id"));
        if (!removed) {
          return c.json({ error: "mapping not found" }, 404);
        }
        return c.body(null, 204);
      },
    );
}
