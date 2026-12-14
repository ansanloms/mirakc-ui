import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createNotificationSettingsStore,
  type NotificationSettingsStore,
} from "./notification-settings.ts";
import { createKv, type Kv } from "./kv.ts";
import { DEFAULT_NOTIFICATION_SETTINGS } from "../lib/notification-settings.ts";

const settingsOf = (overrides: Partial<typeof DEFAULT_NOTIFICATION_SETTINGS> = {}) => ({
  ...DEFAULT_NOTIFICATION_SETTINGS,
  ...overrides,
});

async function withStore(fn: (store: NotificationSettingsStore, kv: Kv) => Promise<void>) {
  const kv = createKv(":memory:");
  try {
    await fn(createNotificationSettingsStore(kv), kv);
  } finally {
    await kv.close();
  }
}

test("get: 未保存なら既定値を返す", async () => {
  await withStore(async (store) => {
    assert.deepStrictEqual(await store.get(), DEFAULT_NOTIFICATION_SETTINGS);
  });
});

test("set: 保存した値を get で読める", async () => {
  await withStore(async (store) => {
    const settings = settingsOf({
      discordWebhookUrl: "https://discord.com/api/webhooks/123/abc",
      onSchedule: true,
      onStart: true,
      onFail: true,
    });
    const saved = await store.set(settings);
    assert.deepStrictEqual(saved, settings);
    assert.deepStrictEqual(await store.get(), settings);
  });
});

test("set: 全上書きする (前回値とのマージはしない)", async () => {
  await withStore(async (store) => {
    await store.set(
      settingsOf({ discordWebhookUrl: "https://discord.com/api/webhooks/1/a", onStart: true }),
    );
    const next = settingsOf();
    await store.set(next);
    assert.deepStrictEqual(await store.get(), next);
  });
});

test("get: url/token 付きでトグル追加前の旧形状の保存値は、url/token を落として false 補完で返す", async () => {
  await withStore(async (store, kv) => {
    // 旧バージョンが保存した 4 フィールドの値を KV に直接入れる。
    await kv.set(["settings", "notification"], {
      url: "https://example.com/legacy",
      token: "tk_legacy",
      discordWebhookUrl: "https://discord.com/api/webhooks/1/a",
      onStart: true,
      onEnd: true,
    });

    assert.deepStrictEqual(await store.get(), {
      discordWebhookUrl: "https://discord.com/api/webhooks/1/a",
      onSchedule: false,
      onStart: true,
      onEnd: true,
      onFail: false,
      onRemove: false,
    });
  });
});

test("複数 store が同じ Kv を共有できる", async () => {
  const kv = createKv(":memory:");
  try {
    const a = createNotificationSettingsStore(kv);
    const b = createNotificationSettingsStore(kv);
    await a.set(
      settingsOf({ discordWebhookUrl: "https://discord.com/api/webhooks/1/x", onStart: true }),
    );
    assert.deepStrictEqual(
      (await b.get()).discordWebhookUrl,
      "https://discord.com/api/webhooks/1/x",
    );
  } finally {
    await kv.close();
  }
});
