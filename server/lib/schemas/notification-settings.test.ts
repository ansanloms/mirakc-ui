import assert from "node:assert/strict";
import { test } from "node:test";
import * as v from "valibot";
import { issueMessage } from "./common.ts";
import {
  DISCORD_WEBHOOK_URL_INVALID_MESSAGE,
  DISCORD_WEBHOOK_URL_REQUIRED_MESSAGE,
  requestPostNotificationSettingsTestDiscordSchema,
  requestPutNotificationSettingsSchema,
} from "./notification-settings.ts";

const url = "https://discord.com/api/webhooks/123/abc";

test("requestPutNotificationSettingsSchema: URL を trim する", () => {
  const result = v.safeParse(requestPutNotificationSettingsSchema, {
    discordWebhookUrl: `  ${url} `,
    onStart: true,
  });
  assert.ok(result.success);
  assert.equal(result.output.discordWebhookUrl, url);
});

test("requestPutNotificationSettingsSchema: イベント有効で URL が空 (空白のみ含む) なら path discordWebhookUrl", () => {
  for (const discordWebhookUrl of [undefined, "", "   "]) {
    const result = v.safeParse(requestPutNotificationSettingsSchema, {
      discordWebhookUrl,
      onFail: true,
    });
    assert.ok(!result.success);
    assert.deepEqual(
      result.issues.map((i) => i.path?.map((p) => String(p.key)).join(".")),
      ["discordWebhookUrl"],
    );
    assert.equal(result.issues[0].message, DISCORD_WEBHOOK_URL_REQUIRED_MESSAGE);
    assert.equal(
      issueMessage(result.issues),
      `discordWebhookUrl: ${DISCORD_WEBHOOK_URL_REQUIRED_MESSAGE}`,
    );
  }
});

test("requestPutNotificationSettingsSchema: 非空で形式不正なら path discordWebhookUrl (イベント無効でも)", () => {
  const result = v.safeParse(requestPutNotificationSettingsSchema, {
    discordWebhookUrl: "https://example.com/x",
  });
  assert.ok(!result.success);
  assert.equal(result.issues[0].message, DISCORD_WEBHOOK_URL_INVALID_MESSAGE);
  assert.equal(result.issues[0].path?.[0].key, "discordWebhookUrl");
});

test("requestPutNotificationSettingsSchema: 全イベント無効なら URL が空でも通る", () => {
  assert.ok(v.safeParse(requestPutNotificationSettingsSchema, {}).success);
});

test("requestPostNotificationSettingsTestDiscordSchema: webhookUrl を trim し、不正なら path webhookUrl", () => {
  const ok = v.safeParse(requestPostNotificationSettingsTestDiscordSchema, {
    webhookUrl: ` ${url} `,
  });
  assert.ok(ok.success);
  assert.equal(ok.output.webhookUrl, url);

  const bad = v.safeParse(requestPostNotificationSettingsTestDiscordSchema, {
    webhookUrl: "https://example.com",
  });
  assert.ok(!bad.success);
  assert.equal(issueMessage(bad.issues), `webhookUrl: ${DISCORD_WEBHOOK_URL_INVALID_MESSAGE}`);
});

test("requestPutNotificationSettingsSchema: 未指定のトグルは false になる", () => {
  const result = v.safeParse(requestPutNotificationSettingsSchema, {
    discordWebhookUrl: ` ${url} `,
    onStart: true,
    onEnd: false,
  });
  assert.ok(result.success);
  assert.deepEqual(result.output, {
    discordWebhookUrl: url,
    onSchedule: false,
    onStart: true,
    onEnd: false,
    onFail: false,
    onRemove: false,
  });
});

test("requestPutNotificationSettingsSchema: どのイベントでも有効なら URL 必須", () => {
  for (const key of ["onSchedule", "onStart", "onEnd", "onFail", "onRemove"]) {
    const result = v.safeParse(requestPutNotificationSettingsSchema, {
      discordWebhookUrl: "",
      [key]: true,
    });
    assert.ok(!result.success, key);
    assert.equal(
      issueMessage(result.issues),
      `discordWebhookUrl: ${DISCORD_WEBHOOK_URL_REQUIRED_MESSAGE}`,
      key,
    );
  }
});

test("requestPutNotificationSettingsSchema: url / token を含む入力は検証エラー", () => {
  for (const value of [
    { url: "https://example.com/x", token: "" },
    { discordWebhookUrl: "", token: "tk" },
  ]) {
    assert.ok(!v.safeParse(requestPutNotificationSettingsSchema, value).success);
  }
});

test("requestPutNotificationSettingsSchema: 不正な型は検証エラー", () => {
  const invalid: unknown[] = [null, { discordWebhookUrl: 1 }, { onStart: "yes" }, { onFail: 1 }];
  for (const value of invalid) {
    assert.ok(
      !v.safeParse(requestPutNotificationSettingsSchema, value).success,
      JSON.stringify(value),
    );
  }
});
