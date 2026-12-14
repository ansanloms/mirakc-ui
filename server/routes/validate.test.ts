import assert from "node:assert/strict";
import { test } from "node:test";
import { createKeywordRulesRoutes } from "./keyword-rules.ts";
import { createNotificationSettingsRoutes } from "./notification-settings.ts";
import { DEFAULT_NOTIFICATION_SETTINGS } from "../lib/notification-settings.ts";

const keywordRules = createKeywordRulesRoutes({
  list: () => Promise.resolve([]),
  add: () => Promise.reject(new Error("呼ばれない")),
  update: () => Promise.reject(new Error("呼ばれない")),
  remove: () => Promise.resolve(false),
});

const notificationSettings = createNotificationSettingsRoutes(
  {
    get: () => Promise.resolve(DEFAULT_NOTIFICATION_SETTINGS),
    set: (settings) => Promise.resolve(settings),
  },
  { sendTestNtfy: () => Promise.resolve(true), sendTestDiscord: () => Promise.resolve(true) },
);

const json = { "content-type": "application/json" };

async function assert400(res: Response, error?: string) {
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(typeof body.error, "string");
  if (error !== undefined) {
    assert.equal(body.error, error);
  }
}

test("from / to の空文字は 400 (未指定はキーの省略だけで表す)", async () => {
  for (const body of [
    { keyword: "x", from: "" },
    { keyword: "x", to: "" },
  ]) {
    await assert400(
      await keywordRules.request("/", {
        method: "POST",
        headers: json,
        body: JSON.stringify(body),
      }),
    );
  }
});

test("壊れた JSON は { error: invalid JSON body } の 400", async () => {
  await assert400(
    await keywordRules.request("/", { method: "POST", headers: json, body: "{" }),
    "invalid JSON body",
  );
});

test("Content-Type が JSON でない要求は 400", async () => {
  const message = "content-type must be application/json";
  for (const headers of [
    {} as Record<string, string>,
    { "content-type": "text/plain" },
    { "content-type": "application/x-www-form-urlencoded" },
  ]) {
    await assert400(
      await keywordRules.request("/", {
        method: "POST",
        headers,
        body: JSON.stringify({ keyword: "x" }),
      }),
      message,
    );
  }
});

test("Content-Type が application/json のパラメータ付きや +json なら本文を検査して受け付ける", async () => {
  const accepting = createKeywordRulesRoutes({
    list: () => Promise.resolve([]),
    add: (input) => Promise.resolve({ ...input, id: crypto.randomUUID(), createdAt: 0 }),
    update: () => Promise.reject(new Error("呼ばれない")),
    remove: () => Promise.resolve(false),
  });
  for (const type of ["application/json; charset=utf-8", "application/merge-patch+json"]) {
    const res = await accepting.request("/", {
      method: "POST",
      headers: { "content-type": type },
      body: JSON.stringify({ keyword: "x" }),
    });
    assert.equal(res.status, 201);
  }
});

test("未知のキーは 400", async () => {
  await assert400(
    await keywordRules.request("/", {
      method: "POST",
      headers: json,
      body: JSON.stringify({ keyword: "x", unknown: 1 }),
    }),
  );
});

test("POST /test/ntfy: token を省いた要求は 400", async () => {
  await assert400(
    await notificationSettings.request("/test/ntfy", {
      method: "POST",
      headers: json,
      body: JSON.stringify({ url: "https://ntfy.sh/topic" }),
    }),
  );
});
