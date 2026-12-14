import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import {
  isValidDiscordWebhookUrl,
  isValidNtfyUrl,
  type NotificationSettings,
  refineNotificationSettingsInput,
} from "../lib/notification-settings.ts";
import {
  requestPostNotificationSettingsTestDiscordSchema,
  requestPostNotificationSettingsTestNtfySchema,
  requestPutNotificationSettingsSchema,
  responseGetNotificationSettingsSchema,
  responsePostNotificationSettingsTestDiscordSchema,
  responsePostNotificationSettingsTestNtfySchema,
  responsePutNotificationSettingsSchema,
} from "../lib/schemas/notification-settings.ts";
import {
  notificationSettingsExample,
  testDiscordExample,
  testNtfyExample,
  testSucceededExample,
} from "../examples/notification-settings.ts";
import { body, errorResponse, json } from "./responses.ts";
import type { ResponsesOf } from "./response.ts";
import { requireJsonBody, validateJson } from "./validate.ts";

/**
 * ルートが必要とするストア操作。NotificationSettingsStore のサブセット
 * (テストでフェイクに差し替えられるよう構造的に定義する)。
 */
export type NotificationSettingsStoreLike = {
  get(): Promise<NotificationSettings>;
  set(settings: NotificationSettings): Promise<NotificationSettings>;
};

/** ntfy へのテスト送信の宛先。 */
export type NtfyTestTarget = { url: string; token: string };

/** Discord へのテスト送信の宛先。 */
export type DiscordTestTarget = { webhookUrl: string };

/** テスト送信の実体 (sendNtfy / sendDiscord のラッパー) を注入する。 */
export type NotificationTestSender = {
  sendTestNtfy(target: NtfyTestTarget): Promise<boolean>;
  sendTestDiscord(target: DiscordTestTarget): Promise<boolean>;
};

const tags = ["notification-settings"];

const getResponses = {
  200: json("処理成功時。未保存の場合は既定値を返す。", responseGetNotificationSettingsSchema, {
    succeeded: notificationSettingsExample,
  }),
};
const putResponses = {
  200: json("保存成功時。保存後の設定を返す。", responsePutNotificationSettingsSchema, {
    succeeded: notificationSettingsExample,
  }),
  400: errorResponse("入力が不正な場合。", "url must be a http(s) URL with a topic"),
};
const testNtfyResponses = {
  200: json("送信成功時。", responsePostNotificationSettingsTestNtfySchema, {
    succeeded: testSucceededExample,
  }),
  400: errorResponse("入力が不正な場合。", "url must be a http(s) URL with a topic"),
  502: errorResponse("ntfy への送信に失敗した場合。", "failed to send test notification"),
};
const testDiscordResponses = {
  200: json("送信成功時。", responsePostNotificationSettingsTestDiscordSchema, {
    succeeded: testSucceededExample,
  }),
  400: errorResponse("入力が不正な場合。", "webhookUrl must be a Discord webhook URL"),
  502: errorResponse("Discord への送信に失敗した場合。", "failed to send test notification"),
};

/**
 * 通知設定の API。`/api/notification-settings` にマウントする。
 *
 * - GET  /              設定 (未保存なら既定値)。token も平文で返す — フォームの
 *                       初期値に必要なため。LAN 内の個人用アプリ前提で許容する
 * - PUT  /              設定の全上書き保存
 * - POST /test/ntfy     ntfy へのテスト送信。body は保存前の draft (url / token)。
 *                       失敗は 502
 * - POST /test/discord  Discord へのテスト送信。body は保存前の draft (webhookUrl)。
 *                       失敗は 502
 */
// 戻り値の型は書かない。`: Hono` と書くと AppType の route 型が空になる。
export function createNotificationSettingsRoutes(
  store: NotificationSettingsStoreLike,
  sender: NotificationTestSender,
) {
  return new Hono()
    .get(
      "/",
      describeRoute({
        operationId: "getApiNotificationSettings",
        summary: "通知設定の取得。",
        description:
          "ntfy への通知設定を取得する。\n\n未保存の場合は通知をすべて無効にした既定値を返す。`token` は平文で返す。",
        tags,
        responses: getResponses,
      }),
      async (c): Promise<ResponsesOf<typeof getResponses>> => c.json(await store.get(), 200),
    )
    .put(
      "/",
      requireJsonBody,
      validateJson(requestPutNotificationSettingsSchema),
      describeRoute({
        operationId: "putApiNotificationSettings",
        summary: "通知設定の保存。",
        description:
          "ntfy への通知設定を保存する。\n\n全項目を入力で上書きする。イベントのトグルが 1 つでも有効な場合は `url` が必須となる。",
        tags,
        requestBody: body(
          requestPutNotificationSettingsSchema,
          "保存する設定。全項目を上書きする。",
          {
            normal: notificationSettingsExample,
          },
        ),
        responses: putResponses,
      }),
      async (c): Promise<ResponsesOf<typeof putResponses>> => {
        const refined = refineNotificationSettingsInput(c.req.valid("json"));
        if (!refined.ok) {
          return c.json({ error: refined.error }, 400);
        }
        return c.json(await store.set(refined.input), 200);
      },
    )
    .post(
      "/test/ntfy",
      requireJsonBody,
      validateJson(requestPostNotificationSettingsTestNtfySchema),
      describeRoute({
        operationId: "postApiNotificationSettingsTestNtfy",
        summary: "ntfy へのテスト通知の送信。",
        description:
          "ntfy へテスト通知を送信する。\n\n保存前の入力値である `url` と `token` を受け取り、実際に ntfy へ送信する。送信に失敗した場合は 502 を返す。",
        tags,
        requestBody: body(
          requestPostNotificationSettingsTestNtfySchema,
          "送信先。保存前の ntfy の入力値を受け取る。",
          { normal: testNtfyExample },
        ),
        responses: testNtfyResponses,
      }),
      async (c): Promise<ResponsesOf<typeof testNtfyResponses>> => {
        const input = c.req.valid("json");
        const url = input.url.trim();
        const token = input.token.trim();
        if (!isValidNtfyUrl(url)) {
          return c.json({ error: "url must be a http(s) URL with a topic" }, 400);
        }

        const ok = await sender.sendTestNtfy({ url, token });
        if (!ok) {
          return c.json({ error: "failed to send test notification" }, 502);
        }
        return c.json({ ok: true as const }, 200);
      },
    )
    .post(
      "/test/discord",
      requireJsonBody,
      validateJson(requestPostNotificationSettingsTestDiscordSchema),
      describeRoute({
        operationId: "postApiNotificationSettingsTestDiscord",
        summary: "Discord へのテスト通知の送信。",
        description:
          "Discord へテスト通知を送信する。\n\n保存前の入力値である `webhookUrl` を受け取り、実際に Discord の Webhook へ送信する。送信に失敗した場合は 502 を返す。",
        tags,
        requestBody: body(
          requestPostNotificationSettingsTestDiscordSchema,
          "送信先。保存前の Discord の入力値を受け取る。",
          { normal: testDiscordExample },
        ),
        responses: testDiscordResponses,
      }),
      async (c): Promise<ResponsesOf<typeof testDiscordResponses>> => {
        const webhookUrl = c.req.valid("json").webhookUrl.trim();
        if (!isValidDiscordWebhookUrl(webhookUrl)) {
          return c.json({ error: "webhookUrl must be a Discord webhook URL" }, 400);
        }

        const ok = await sender.sendTestDiscord({ webhookUrl });
        if (!ok) {
          return c.json({ error: "failed to send test notification" }, 502);
        }
        return c.json({ ok: true as const }, 200);
      },
    );
}
