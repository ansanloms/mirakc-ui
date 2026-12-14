/**
 * 通知設定のスキーマ (内部 API の単一ソース)。
 * OpenAPI の component 名は v.metadata({ ref }) に持つ。
 */
import * as v from "valibot";

const notificationSettingsDescription =
  "Discord への録画イベント通知の設定。\n\n各イベントのトグルが 1 つでも有効な場合は、`discordWebhookUrl` が必須となる。";

const discordWebhookUrl = v.pipe(
  v.string(),
  v.description(
    "通知先 Discord の Incoming Webhook URL。空文字は Discord への通知を無効にすることを表す。",
  ),
);
const toggleDescriptions = {
  onSchedule: "録画予約の登録 (キーワード自動録画と手動) を通知するか。",
  onStart: "録画開始を通知するか。",
  onEnd: "録画終了を通知するか。",
  onFail: "録画失敗を通知するか。",
  onRemove: "録画予約の削除を通知するか。",
} as const;
const toggle = (key: keyof typeof toggleDescriptions) =>
  v.pipe(v.boolean(), v.description(toggleDescriptions[key]));
const optionalToggle = (key: keyof typeof toggleDescriptions) => v.optional(toggle(key), false);

export const notificationSettingsSchema = v.pipe(
  v.strictObject({
    discordWebhookUrl,
    onSchedule: toggle("onSchedule"),
    onStart: toggle("onStart"),
    onEnd: toggle("onEnd"),
    onFail: toggle("onFail"),
    onRemove: toggle("onRemove"),
  }),
  v.description(notificationSettingsDescription),
  v.metadata({ ref: "NotificationSettings" }),
);

/**
 * PUT の入力。実装は未指定の discordWebhookUrl を ""、トグルを false で補う
 * ため、NotificationSettings (全キー必須) とは別に定義する。
 */
export const requestPutNotificationSettingsSchema = v.pipe(
  v.strictObject({
    discordWebhookUrl: v.optional(discordWebhookUrl, ""),
    onSchedule: optionalToggle("onSchedule"),
    onStart: optionalToggle("onStart"),
    onEnd: optionalToggle("onEnd"),
    onFail: optionalToggle("onFail"),
    onRemove: optionalToggle("onRemove"),
  }),
  v.description(notificationSettingsDescription),
  v.metadata({ ref: "RequestPutNotificationSettings" }),
);

export const responseGetNotificationSettingsSchema = v.pipe(
  v.intersect([notificationSettingsSchema]),
  v.description(notificationSettingsDescription),
  v.metadata({ ref: "ResponseGetNotificationSettings" }),
);

export const responsePutNotificationSettingsSchema = v.pipe(
  v.intersect([notificationSettingsSchema]),
  v.description(notificationSettingsDescription),
  v.metadata({ ref: "ResponsePutNotificationSettings" }),
);

export const requestPostNotificationSettingsTestDiscordSchema = v.pipe(
  v.object({
    webhookUrl: v.pipe(v.string(), v.description("通知先 Discord の Incoming Webhook URL。")),
  }),
  v.description(
    "Discord へのテスト通知の送信先。\n\n保存前の入力値 (webhookUrl) をそのまま受け取り、実際に Discord の Webhook へ送信する。",
  ),
  v.metadata({ ref: "RequestPostNotificationSettingsTestDiscord" }),
);

const testResultDescription = "テスト通知の送信結果。";

export const responsePostNotificationSettingsTestDiscordSchema = v.pipe(
  v.object({
    ok: v.pipe(v.literal(true), v.description("テスト通知の送信に成功したことを表す。")),
  }),
  v.description(testResultDescription),
  v.metadata({ ref: "ResponsePostNotificationSettingsTestDiscord" }),
);
