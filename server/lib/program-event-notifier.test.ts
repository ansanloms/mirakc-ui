import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  type NotificationSettings,
} from "./notification-settings.ts";
import type { NotificationPayload } from "./notification.ts";
import { createProgramEventNotifier } from "./program-event-notifier.ts";
import { fakeFetch, fetchResolving } from "../test-helpers.ts";

const webhookUrl = "https://discord.com/api/webhooks/123/abc";

function setup(initial: Partial<NotificationSettings>) {
  let settings: NotificationSettings = { ...DEFAULT_NOTIFICATION_SETTINGS, ...initial };
  const sent: { webhookUrl: string; notification: NotificationPayload }[] = [];
  const fetched: string[] = [];
  let reads = 0;
  const fetchFn = fakeFetch((input) => {
    fetched.push(String(input));
    return Promise.resolve(new Response("not found", { status: 404 }));
  });
  const notifier = createProgramEventNotifier({
    apiUrl: "http://mirakc/api",
    timeZone: "Asia/Tokyo",
    getSettings: () => {
      reads++;
      return Promise.resolve(settings);
    },
    sendDiscord: (target, notification) => {
      sent.push({ webhookUrl: target.webhookUrl, notification });
      return Promise.resolve(true);
    },
    fetchFn,
  });
  return {
    notifier,
    sent,
    fetched,
    reads: () => reads,
    update: (next: Partial<NotificationSettings>) => {
      settings = { ...settings, ...next };
    },
  };
}

test("notifyIfEnabled: トグルが有効で通知先が妥当なときだけ送り、設定は毎回読む", async () => {
  const s = setup({ onSchedule: false, discordWebhookUrl: webhookUrl });
  assert.deepStrictEqual(
    await s.notifier.notifyIfEnabled("onSchedule", { title: "t", message: "m" }),
    false,
  );
  assert.deepStrictEqual(s.sent.length, 0);
  s.update({ onSchedule: true });
  assert.deepStrictEqual(
    await s.notifier.notifyIfEnabled("onSchedule", { title: "t", message: "m" }),
    true,
  );
  assert.deepStrictEqual(s.sent.length, 1);
  assert.deepStrictEqual(s.sent[0].webhookUrl, webhookUrl);
  assert.deepStrictEqual(s.reads(), 2);
});

test("onScheduleCreated: 渡された番組情報で通知する", async () => {
  const s = setup({ onSchedule: true, discordWebhookUrl: webhookUrl });
  await s.notifier.onScheduleCreated({ program: { id: 5, name: "番組" } });
  assert.deepStrictEqual(s.sent.length, 1);
  assert.ok(s.sent[0].notification.title.includes("番組"));
});

test("onScheduleRemoved: onRemove が無効なら送らない", async () => {
  const s = setup({ onRemove: false, discordWebhookUrl: webhookUrl });
  await s.notifier.onScheduleRemoved(5);
  assert.deepStrictEqual(s.sent.length, 0);
});

test("onScheduleCreated / onScheduleRemoved: 失敗は握ってログに出す", async (t) => {
  const error = t.mock.method(console, "error", () => {});
  const notifier = createProgramEventNotifier({
    apiUrl: "http://mirakc/api",
    timeZone: "Asia/Tokyo",
    getSettings: () => Promise.reject(new Error("kv down")),
    sendDiscord: () => Promise.resolve(true),
    fetchFn: fetchResolving("", 404),
  });
  await notifier.onScheduleCreated({ program: { id: 1 } });
  await notifier.onScheduleRemoved(1);
  const heads = error.mock.calls.map((c) => c.arguments[0]);
  assert.deepStrictEqual(
    heads.filter((h) => h === "[main] schedule notification failed:").length,
    1,
  );
  assert.deepStrictEqual(
    heads.filter((h) => h === "[main] unschedule notification failed:").length,
    1,
  );
});

test("onRecordingEvent: トグル OFF なら番組情報を取りに行かず、ON なら通知する", async () => {
  const s = setup({ onStart: false, discordWebhookUrl: webhookUrl });
  await s.notifier.onRecordingEvent({ kind: "started", programId: 7 });
  assert.deepStrictEqual(s.fetched.length, 0);
  assert.deepStrictEqual(s.sent.length, 0);
  assert.deepStrictEqual(s.reads(), 1);

  s.update({ onStart: true });
  await s.notifier.onRecordingEvent({ kind: "started", programId: 7 });
  assert.ok(s.fetched.includes("http://mirakc/api/programs/7"));
  assert.deepStrictEqual(s.sent.length, 1);
  // 事前判定と送信時で設定を読み直す (2 回)。
  assert.deepStrictEqual(s.reads(), 3);
});

test("onRecordingEvent: 種別ごとに対応するトグルを見る", async () => {
  const s = setup({ onEnd: true, discordWebhookUrl: webhookUrl });
  await s.notifier.onRecordingEvent({ kind: "started", programId: 1 });
  await s.notifier.onRecordingEvent({ kind: "failed", programId: 1 });
  assert.deepStrictEqual(s.sent.length, 0);
  await s.notifier.onRecordingEvent({ kind: "stopped", programId: 1 });
  assert.deepStrictEqual(s.sent.length, 1);
});

test("onRecordingEvent: 送信の失敗は握らず呼び出し元へ返す", async () => {
  const notifier = createProgramEventNotifier({
    apiUrl: "http://mirakc/api",
    timeZone: "Asia/Tokyo",
    getSettings: () =>
      Promise.resolve({
        ...DEFAULT_NOTIFICATION_SETTINGS,
        onStart: true,
        discordWebhookUrl: webhookUrl,
      }),
    sendDiscord: () => Promise.reject(new Error("send failed")),
    fetchFn: fetchResolving("", 404),
  });
  await assert.rejects(notifier.onRecordingEvent({ kind: "started", programId: 1 }), {
    message: "send failed",
  });
});
