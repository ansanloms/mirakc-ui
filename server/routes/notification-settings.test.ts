import assert from "node:assert/strict";
import { test } from "node:test";
import { createNotificationSettingsRoutes } from "./notification-settings.ts";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  type NotificationSettings,
} from "../lib/notification-settings.ts";

function fakeStore(initial?: NotificationSettings) {
  let settings = initial ?? DEFAULT_NOTIFICATION_SETTINGS;
  return {
    get: () => Promise.resolve(settings),
    set: (next: NotificationSettings) => {
      settings = next;
      return Promise.resolve(settings);
    },
  };
}

function fakeSender(result: boolean) {
  const discord: { webhookUrl: string }[] = [];
  return {
    discord,
    sendTestDiscord: (target: { webhookUrl: string }) => {
      discord.push(target);
      return Promise.resolve(result);
    },
  };
}

test("GET /: 設定を返す (未保存なら既定値)", async () => {
  const app = createNotificationSettingsRoutes(fakeStore(), fakeSender(true));

  const res = await app.request("/");
  assert.deepStrictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), DEFAULT_NOTIFICATION_SETTINGS);
});

test("PUT /: 設定を保存して返す", async () => {
  const store = fakeStore();
  const app = createNotificationSettingsRoutes(store, fakeSender(true));

  const res = await app.request("/", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      discordWebhookUrl: " https://discord.com/api/webhooks/123/abc ",
      onStart: true,
      onEnd: false,
    }),
  });
  assert.deepStrictEqual(res.status, 200);
  const body = await res.json();
  assert.deepStrictEqual(body.discordWebhookUrl, "https://discord.com/api/webhooks/123/abc");
  assert.deepStrictEqual(await store.get(), body);
});

test("PUT /: 不正な入力は 400", async () => {
  const app = createNotificationSettingsRoutes(fakeStore(), fakeSender(true));

  const bodies = [
    // イベント有効なのに discordWebhookUrl が空。
    { discordWebhookUrl: "", onStart: true, onEnd: false },
    { discordWebhookUrl: "not a url", onStart: false, onEnd: false },
    // 廃止した url / token を送る旧クライアント。
    { url: "https://example.com/x", token: "", onStart: false, onEnd: false },
  ];
  for (const body of bodies) {
    const res = await app.request("/", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.deepStrictEqual(res.status, 400, JSON.stringify(body));
    await res.body?.cancel();
  }
});

test("POST /test/discord: draft の webhookUrl で Discord テスト送信する", async () => {
  const sender = fakeSender(true);
  const app = createNotificationSettingsRoutes(fakeStore(), sender);

  const res = await app.request("/test/discord", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      webhookUrl: " https://discord.com/api/webhooks/123/abc ",
    }),
  });
  assert.deepStrictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), { ok: true });
  assert.deepStrictEqual(sender.discord, [
    { webhookUrl: "https://discord.com/api/webhooks/123/abc" },
  ]);
});

test("POST /test/discord: 不正な webhookUrl は 400、送信失敗は 502", async () => {
  const sender = fakeSender(true);
  const invalid = await createNotificationSettingsRoutes(fakeStore(), sender).request(
    "/test/discord",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ webhookUrl: "https://example.com/not-a-webhook" }),
    },
  );
  assert.deepStrictEqual(invalid.status, 400);
  await invalid.body?.cancel();
  assert.deepStrictEqual(sender.discord, []);

  const failed = await createNotificationSettingsRoutes(fakeStore(), fakeSender(false)).request(
    "/test/discord",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        webhookUrl: "https://discord.com/api/webhooks/123/abc",
      }),
    },
  );
  assert.deepStrictEqual(failed.status, 502);
  await failed.body?.cancel();
});
