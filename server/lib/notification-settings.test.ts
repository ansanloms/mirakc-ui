import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  hasEnabledDestination,
  isValidDiscordWebhookUrl,
  normalizeNotificationSettings,
  type NotificationSettings,
} from "./notification-settings.ts";

test("normalize: 新形状はそのまま通す", () => {
  const settings = {
    discordWebhookUrl: "https://discord.com/api/webhooks/123/abc",
    onSchedule: true,
    onStart: true,
    onEnd: false,
    onFail: true,
    onRemove: false,
  };
  assert.deepStrictEqual(normalizeNotificationSettings(settings), settings);
});

test("normalize: 旧形状 (onStart/onEnd のみ) は新トグルを false 補完", () => {
  assert.deepStrictEqual(normalizeNotificationSettings({ onStart: true, onEnd: false }), {
    discordWebhookUrl: "",
    onSchedule: false,
    onStart: true,
    onEnd: false,
    onFail: false,
    onRemove: false,
  });
});

test("normalize: url/token 付きの旧形状は読み捨て、discordWebhookUrl とトグルを保つ", () => {
  assert.deepStrictEqual(
    normalizeNotificationSettings({
      url: "https://example.com/x",
      token: "tk",
      discordWebhookUrl: "https://discord.com/api/webhooks/123/abc",
      onSchedule: true,
      onStart: false,
      onEnd: true,
      onFail: false,
      onRemove: true,
    }),
    {
      discordWebhookUrl: "https://discord.com/api/webhooks/123/abc",
      onSchedule: true,
      onStart: false,
      onEnd: true,
      onFail: false,
      onRemove: true,
    },
  );
});

test("normalize: discordWebhookUrl 無しは空で補完", () => {
  const result = normalizeNotificationSettings({
    onSchedule: false,
    onStart: false,
    onEnd: false,
    onFail: false,
    onRemove: false,
  });
  assert.deepStrictEqual(result?.discordWebhookUrl, "");
});

test("normalize: 不正な形は null", () => {
  assert.deepStrictEqual(normalizeNotificationSettings(null), null);
  assert.deepStrictEqual(normalizeNotificationSettings({ onStart: "yes" }), null);
  // discordWebhookUrl が string 以外なら null。
  assert.deepStrictEqual(normalizeNotificationSettings({ discordWebhookUrl: 1 }), null);
});

test("DEFAULT_NOTIFICATION_SETTINGS: 既定値", () => {
  assert.deepStrictEqual(DEFAULT_NOTIFICATION_SETTINGS.onSchedule, false);
  assert.deepStrictEqual(DEFAULT_NOTIFICATION_SETTINGS.discordWebhookUrl, "");
});

test("isValidDiscordWebhookUrl: discord(app).com の webhook 形式のみ true", () => {
  assert.deepStrictEqual(
    isValidDiscordWebhookUrl("https://discord.com/api/webhooks/123/abc-DEF_0"),
    true,
  );
  assert.deepStrictEqual(
    isValidDiscordWebhookUrl("https://discordapp.com/api/webhooks/123456789/tok"),
    true,
  );
  // API バージョン付き、サブドメイン (canary / ptb)、末尾スラッシュも許容する。
  assert.deepStrictEqual(
    isValidDiscordWebhookUrl("https://discord.com/api/v10/webhooks/1/tok"),
    true,
  );
  assert.deepStrictEqual(
    isValidDiscordWebhookUrl("https://canary.discord.com/api/webhooks/1/tok/"),
    true,
  );

  assert.deepStrictEqual(isValidDiscordWebhookUrl(""), false);
  // http は不可 (Discord は https のみ)。
  assert.deepStrictEqual(isValidDiscordWebhookUrl("http://discord.com/api/webhooks/1/tok"), false);
  // 別ホスト。
  assert.deepStrictEqual(isValidDiscordWebhookUrl("https://example.com/api/webhooks/1/tok"), false);
  // token 欠落。
  assert.deepStrictEqual(isValidDiscordWebhookUrl("https://discord.com/api/webhooks/123"), false);
  // id が数値でない。
  assert.deepStrictEqual(
    isValidDiscordWebhookUrl("https://discord.com/api/webhooks/abc/tok"),
    false,
  );
});

test("hasEnabledDestination: トグル ON かつ妥当な Discord Webhook URL で true", () => {
  const base: NotificationSettings = {
    ...DEFAULT_NOTIFICATION_SETTINGS,
    onFail: true,
  };
  // 通知先が無ければ false。
  assert.deepStrictEqual(hasEnabledDestination(base, "onFail"), false);
  const withDiscord = {
    ...base,
    discordWebhookUrl: "https://discord.com/api/webhooks/1/tok",
  };
  assert.deepStrictEqual(hasEnabledDestination(withDiscord, "onFail"), true);
  // トグル OFF なら通知先があっても false。
  assert.deepStrictEqual(hasEnabledDestination(withDiscord, "onStart"), false);
});
