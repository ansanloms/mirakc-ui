import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import type { LiveCommentMapping, LiveCommentMappingInput } from "../lib/live-comment-settings.ts";
import type { CollectionStore } from "../store/kv.ts";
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
import { body, crudResponses, idParam, notFoundJson, type ResponsesOf } from "./responses.ts";
import { requireJsonBody, validateJson } from "./validate.ts";

/**
 * ルートが必要とするストア操作。LiveCommentMappingStore (SQLite) のサブセット
 * (テストでフェイクに差し替えられるよう構造的に定義する)。
 */
export type LiveCommentMappingStoreLike = Pick<
  CollectionStore<LiveCommentMapping, LiveCommentMappingInput>,
  "list" | "add" | "update" | "remove"
>;

const tags = ["live-comment-settings"];
const {
  get: getResponses,
  post: postResponses,
  put: putResponses,
  delete: deleteResponses,
} = crudResponses({
  list: {
    schema: responseGetLiveCommentSettingsSchema,
    examples: { succeeded: [liveCommentMappingExample] },
  },
  create: {
    description: "登録成功時。採番後の割り当てを返す。",
    schema: responsePostLiveCommentSettingsSchema,
    examples: { succeeded: liveCommentMappingExample },
  },
  update: {
    description: "更新成功時。更新後の割り当てを返す。",
    schema: responsePutLiveCommentSettingsIdSchema,
    examples: { succeeded: liveCommentMappingExample },
  },
  invalidExample: "channelId: invalid channel id for nx-jikkyo: ch2646436",
  notFound: { description: "対象の割り当てが存在しない場合。", example: "mapping not found" },
});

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
          "登録済みの実況コメント割り当ての一覧を取得する。\n\n1 件ごとに、チャンネルと、取得元 (ニコニコ実況/NX-Jikkyo) およびその実況チャンネル ID の割り当てを返す。",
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
          "実況コメントのチャンネル割り当てを登録する。\n\n有効な割り当ては実況チャンネル ID の形式を検証する。同じチャンネルに別の取得元を割り当てるときは別の割り当てとして登録する。同じチャンネルと取得元の割り当てを複数登録した場合は、有効な割り当てのうち一覧 (作成日時の新しい順) で最初のものを使う。",
        tags,
        requestBody: body(requestPostLiveCommentSettingsSchema, "登録する割り当て。", {
          normal: liveCommentMappingInputExample,
        }),
        responses: postResponses,
      }),
      async (c): Promise<ResponsesOf<typeof postResponses>> => {
        const mapping = await store.add(c.req.valid("json"));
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
        const updated = await store.update(c.req.param("id"), c.req.valid("json"));
        if (updated === null) {
          return notFoundJson(c, "mapping not found");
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
          return notFoundJson(c, "mapping not found");
        }
        return c.body(null, 204);
      },
    );
}
