/**
 * Discord 通知設定の型・バリデーション・URL ヘルパ。
 *
 * ランタイム固有の API に依存しない純粋モジュールで、server (API・通知送信) と
 * client (フォーム検証・テストボタン活性判定) の両方から runtime import
 * される (server/lib/keyword-rules.ts と同じ共有パターン)。永続化は
 * server/store/notification-settings.ts (SQLite) が担う。
 */
import * as v from "valibot";
import { issueMessage } from "./schemas/common.ts";
import {
  isValidDiscordWebhookUrl,
  NOTIFICATION_EVENT_KEYS,
  notificationSettingsSchema,
  requestPutNotificationSettingsSchema,
} from "./schemas/notification-settings.ts";

export { isValidDiscordWebhookUrl, NOTIFICATION_EVENT_KEYS };

export type NotificationEventKey = (typeof NOTIFICATION_EVENT_KEYS)[number];

/**
 * 通知設定。schemas/notification-settings.ts の valibot スキーマを型の
 * 単一ソースとする。通知先 (Discord の discordWebhookUrl) と onSchedule /
 * onStart / onEnd / onFail / onRemove のトグルを持つ。
 */
export type NotificationSettings = v.InferOutput<typeof notificationSettingsSchema>;

/** 未保存時の既定値。通知はすべて無効。 */
export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  discordWebhookUrl: "",
  onSchedule: false,
  onStart: false,
  onEnd: false,
  onFail: false,
  onRemove: false,
};

/**
 * KV 等から読んだ値を正規化する。トグル追加前 (onStart / onEnd のみ) や
 * discordWebhookUrl 無しの旧形状は既定値で補完し、保存済み設定を壊さない。
 * 旧形状の url / token は読み捨てる。形が不正なら null。
 */
export function normalizeNotificationSettings(value: unknown): NotificationSettings | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const settings = value as Record<string, unknown>;
  if (settings.discordWebhookUrl !== undefined && typeof settings.discordWebhookUrl !== "string") {
    return null;
  }
  for (const key of NOTIFICATION_EVENT_KEYS) {
    if (settings[key] !== undefined && typeof settings[key] !== "boolean") {
      return null;
    }
  }
  return {
    ...DEFAULT_NOTIFICATION_SETTINGS,
    discordWebhookUrl:
      typeof settings.discordWebhookUrl === "string" ? settings.discordWebhookUrl : "",
    ...Object.fromEntries(
      NOTIFICATION_EVENT_KEYS.filter((key) => typeof settings[key] === "boolean").map((key) => [
        key,
        settings[key],
      ]),
    ),
  };
}

/**
 * イベント `key` のトグルが有効で、かつ妥当な Discord Webhook URL があるか。送信側 (notifyIfEnabled・SSE
 * ハンドラ) の発火判定を 1 箇所に集約する。
 */
export function hasEnabledDestination(
  settings: NotificationSettings,
  key: NotificationEventKey,
): boolean {
  return settings[key] && isValidDiscordWebhookUrl(settings.discordWebhookUrl);
}

export type ParseResult = { ok: true; input: NotificationSettings } | { ok: false; error: string };

/**
 * API 入力を入力スキーマ (schemas/notification-settings.ts) で検証する。URL は trim 済みで、
 * トグルは未指定なら false。
 */
export function parseNotificationSettingsInput(value: unknown): ParseResult {
  const parsed = v.safeParse(requestPutNotificationSettingsSchema, value);
  if (!parsed.success) {
    return { ok: false, error: issueMessage(parsed.issues) };
  }
  return { ok: true, input: parsed.output };
}
