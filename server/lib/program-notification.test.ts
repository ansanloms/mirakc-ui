import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { MirakcHttpError } from "./mirakc.ts";
import { notifyProgramEvent } from "./program-notification.ts";
import { fakeFetch, fetchResolving } from "../test-helpers.ts";

test("notifyProgramEvent: 番組名・チャンネル名・放送時間を入れて出し分ける", async () => {
  // 2026-01-02T03:04:00+09:00 から 30 分の番組。
  const startAt = Temporal.Instant.from("2026-01-01T18:04:00Z").epochMilliseconds;
  const fetchFn = fakeFetch((input) => {
    const url = String(input);
    if (url === "http://mirakc:40772/api/programs/123") {
      return Promise.resolve(
        Response.json({
          id: 123,
          name: "ニュースウォッチ",
          startAt,
          duration: 30 * 60 * 1000,
          networkId: 32736,
          serviceId: 1024,
        }),
      );
    }
    if (url === "http://mirakc:40772/api/services") {
      return Promise.resolve(
        Response.json([
          { id: 1, networkId: 32736, serviceId: 1024, name: "NHK総合" },
          { id: 2, networkId: 32737, serviceId: 1032, name: "Eテレ" },
        ]),
      );
    }
    return Promise.resolve(new Response("not found", { status: 404 }));
  });

  const notifications: { title: string; message: string }[] = [];
  const deps = {
    apiUrl: "http://mirakc:40772/api",
    notify: (n: { title: string; message: string }) => {
      notifications.push({ title: n.title, message: n.message });
      return Promise.resolve(true);
    },
    fetchFn,
    timeZone: "Asia/Tokyo",
  };

  await notifyProgramEvent(deps, { key: "started", programId: 123 });
  await notifyProgramEvent(deps, { key: "stopped", programId: 123 });

  assert.deepStrictEqual(notifications.length, 2);
  assert.deepStrictEqual(notifications[0].title, "録画開始: ニュースウォッチ");
  assert.deepStrictEqual(
    notifications[0].message,
    "録画を開始しました。\nNHK総合\n2026/01/02 03:04 〜 03:34",
  );
  assert.deepStrictEqual(notifications[1].title, "録画終了: ニュースウォッチ");
  assert.deepStrictEqual(
    notifications[1].message,
    "録画を終了しました。\nNHK総合\n2026/01/02 03:04 〜 03:34",
  );
});

test("notifyProgramEvent: サービス一覧が取れなくてもチャンネル名抜きで通知する", async (t) => {
  const errorLog = mock.method(console, "error", () => {});
  t.after(() => errorLog.mock.restore());
  const startAt = Temporal.Instant.from("2026-01-01T18:04:00Z").epochMilliseconds;
  const fetchFn = fakeFetch((input) => {
    const url = String(input);
    if (url.endsWith("/programs/123")) {
      return Promise.resolve(
        Response.json({
          id: 123,
          name: "ニュースウォッチ",
          startAt,
          duration: 30 * 60 * 1000,
          networkId: 32736,
          serviceId: 1024,
        }),
      );
    }
    return Promise.resolve(new Response("ng", { status: 500 }));
  });

  const notifications: { message: string }[] = [];
  await notifyProgramEvent(
    {
      apiUrl: "http://mirakc:40772/api",
      notify: (n) => {
        notifications.push({ message: n.message });
        return Promise.resolve(true);
      },
      fetchFn,
      timeZone: "Asia/Tokyo",
    },
    { key: "started", programId: 123 },
  );

  assert.deepStrictEqual(
    notifications[0].message,
    "録画を開始しました。\n2026/01/02 03:04 〜 03:34",
  );
  const logged = errorLog.mock.calls.filter(
    (c) =>
      c.arguments[0] === "[mirakc-events] failed to fetch services:" &&
      c.arguments[1] instanceof MirakcHttpError &&
      c.arguments[1].status === 500,
  );
  assert.deepStrictEqual(logged.length, 1);
});

test("notifyProgramEvent: program 直渡しなら /programs を引かない", async () => {
  const startAt = Temporal.Instant.from("2026-01-01T18:04:00Z").epochMilliseconds;
  const requested: string[] = [];
  const fetchFn = fakeFetch((input) => {
    const url = String(input);
    requested.push(url);
    if (url.endsWith("/services")) {
      return Promise.resolve(
        Response.json([{ id: 1, networkId: 32736, serviceId: 1024, name: "NHK総合" }]),
      );
    }
    return Promise.resolve(new Response("not found", { status: 404 }));
  });

  const notifications: { title: string; message: string }[] = [];
  await notifyProgramEvent(
    {
      apiUrl: "http://mirakc:40772/api",
      notify: (n) => {
        notifications.push({ title: n.title, message: n.message });
        return Promise.resolve(true);
      },
      fetchFn,
      timeZone: "Asia/Tokyo",
    },
    {
      key: "scheduled",
      programId: 123,
      program: {
        name: "ニュースウォッチ",
        startAt,
        duration: 30 * 60 * 1000,
        networkId: 32736,
        serviceId: 1024,
      },
    },
  );

  assert.deepStrictEqual(
    requested.some((url) => url.includes("/programs/")),
    false,
  );
  assert.deepStrictEqual(notifications[0].title, "録画登録: ニュースウォッチ");
  assert.deepStrictEqual(
    notifications[0].message,
    "録画予約を登録しました。\nNHK総合\n2026/01/02 03:04 〜 03:34",
  );
});

test("notifyProgramEvent: failed / unscheduled の文言を出し分ける", async () => {
  const fetchFn = fetchResolving("ng", 404);

  const notifications: { title: string; message: string }[] = [];
  const deps = {
    apiUrl: "http://mirakc:40772/api",
    notify: (n: { title: string; message: string }) => {
      notifications.push({ title: n.title, message: n.message });
      return Promise.resolve(true);
    },
    fetchFn,
    timeZone: "Asia/Tokyo",
  };

  await notifyProgramEvent(deps, { key: "failed", programId: 1 });
  await notifyProgramEvent(deps, { key: "unscheduled", programId: 1 });

  assert.deepStrictEqual(notifications[0].title, "録画失敗: 番組 ID: 1");
  assert.deepStrictEqual(notifications[0].message, "録画に失敗しました。");
  assert.deepStrictEqual(notifications[1].title, "録画削除: 番組 ID: 1");
  assert.deepStrictEqual(notifications[1].message, "録画予約を削除しました。");
});

test("notifyProgramEvent: 番組情報が取れなくても通知は出す", async (t) => {
  const errorLog = mock.method(console, "error", () => {});
  t.after(() => errorLog.mock.restore());
  const fetchFn = fetchResolving("ng", 404);

  const notifications: { title: string }[] = [];
  await notifyProgramEvent(
    {
      apiUrl: "http://mirakc:40772/api",
      notify: (n) => {
        notifications.push({ title: n.title });
        return Promise.resolve(true);
      },
      fetchFn,
      timeZone: "Asia/Tokyo",
    },
    { key: "started", programId: 456 },
  );

  assert.deepStrictEqual(notifications.length, 1);
  assert.deepStrictEqual(notifications[0].title.includes("456"), true);
  const logged = errorLog.mock.calls.filter(
    (c) =>
      c.arguments[0] === "[mirakc-events] failed to fetch program:" &&
      c.arguments[1] instanceof MirakcHttpError &&
      c.arguments[1].status === 404,
  );
  assert.deepStrictEqual(logged.length, 1);
});
