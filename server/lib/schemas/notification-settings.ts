/**
 * 通知設定のスキーマ (内部 API の単一ソース)。
 * OpenAPI の component 名は v.metadata({ ref }) に持つ。
 */
import * as v from "valibot";

/**
 * 通知イベントのトグルキー (表示順)。
 * 録画登録 → 開始 → 終了 → 失敗 → 削除。
 */
export const NOTIFICATION_EVENT_KEYS = [
  "onSchedule",
  "onStart",
  "onEnd",
  "onFail",
  "onRemove",
] as const;

/**
 * Discord の Incoming Webhook URL か。`https` かつ host が discord(app).com 系
 * (ptb. / canary. サブドメイン含む)、path が `/api[/vN]/webhooks/{id}/{token}`
 * 形式かを緩く判定する。投稿は POST するだけなので厳密検証はせず、明らかな
 * 誤入力 (別サービスの URL・トピック欠落) の保存を防ぐ程度に留める。
 */
export function isValidDiscordWebhookUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") {
    return false;
  }
  const host = parsed.hostname;
  const hostOk =
    host === "discord.com" ||
    host === "discordapp.com" ||
    host.endsWith(".discord.com") ||
    host.endsWith(".discordapp.com");
  if (!hostOk) {
    return false;
  }
  const path = parsed.pathname.replace(/\/$/, "");
  return /^\/api(?:\/v\d+)?\/webhooks\/\d+\/[\w-]+$/.test(path);
}

/** discordWebhookUrl の issue のメッセージ。同じ path (discordWebhookUrl) に付くので、メッセージで区別できるよう定数にしている。 */
export const DISCORD_WEBHOOK_URL_REQUIRED_MESSAGE = "is required when notification is enabled";
export const DISCORD_WEBHOOK_URL_INVALID_MESSAGE = "must be a Discord webhook URL";

const notificationSettingsDescription =
  "Discord への録画イベント通知の設定。\n\n各イベントのトグルが 1 つでも有効な場合は、`discordWebhookUrl` が必須となる。";

const discordWebhookUrl = v.pipe(
  v.string(),
  v.description(
    "通知先 Discord の Incoming Webhook URL。空文字は Discord への通知を無効にすることを表す。",
  ),
);
// 入力用。空文字 (通知先なし) か Discord の Webhook URL だけを通す。
const discordWebhookUrlInput = v.pipe(
  v.string(),
  v.trim(),
  v.check(
    (url) => url === "" || isValidDiscordWebhookUrl(url),
    DISCORD_WEBHOOK_URL_INVALID_MESSAGE,
  ),
  v.description(
    "通知先 Discord の Incoming Webhook URL。空文字は Discord への通知を無効にすることを表す。前後の空白は取り除き、空でない場合は Discord の Webhook URL の形式に合わない値は受け付けない。",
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
    discordWebhookUrl: v.optional(discordWebhookUrlInput, ""),
    onSchedule: optionalToggle("onSchedule"),
    onStart: optionalToggle("onStart"),
    onEnd: optionalToggle("onEnd"),
    onFail: optionalToggle("onFail"),
    onRemove: optionalToggle("onRemove"),
  }),
  v.forward(
    v.partialCheck(
      [["discordWebhookUrl"], ...NOTIFICATION_EVENT_KEYS.map((key) => [key] as [typeof key])],
      (input) =>
        input.discordWebhookUrl !== "" || NOTIFICATION_EVENT_KEYS.every((key) => !input[key]),
      DISCORD_WEBHOOK_URL_REQUIRED_MESSAGE,
    ),
    ["discordWebhookUrl"],
  ),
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
    webhookUrl: v.pipe(
      v.string(),
      v.trim(),
      v.check(isValidDiscordWebhookUrl, DISCORD_WEBHOOK_URL_INVALID_MESSAGE),
      v.description(
        "通知先 Discord の Incoming Webhook URL。前後の空白は取り除き、Discord の Webhook URL の形式に合わない値は受け付けない。",
      ),
    ),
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
