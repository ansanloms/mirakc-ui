import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeCollectionStore } from "./fake-store.ts";
import { createLiveCommentSettingsRoutes } from "./live-comment-settings.ts";
import type { LiveCommentMapping, LiveCommentMappingInput } from "../lib/live-comment-settings.ts";

function fakeStore(initial: LiveCommentMapping[] = []) {
  const fill = (input: LiveCommentMappingInput) => ({
    ...input,
    enabled: input.enabled ?? true,
  });
  return fakeCollectionStore<LiveCommentMapping, LiveCommentMappingInput>(initial, {
    build: (input, id, createdAt) => ({ ...fill(input), id, createdAt }),
    rebuild: (input, existing) => ({
      ...fill(input),
      id: existing.id,
      createdAt: existing.createdAt,
    }),
  });
}

function mappingOf(overrides: Partial<LiveCommentMapping> = {}): LiveCommentMapping {
  return {
    id: "a",
    channel: "27",
    source: "nx-jikkyo",
    channelId: "jk1",
    enabled: true,
    createdAt: 1,
    ...overrides,
  };
}

test("GET /: 割り当て一覧を返す", async () => {
  const mapping = mappingOf();
  const app = createLiveCommentSettingsRoutes(fakeStore([mapping]));
  const res = await app.request("/");
  assert.deepStrictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), [mapping]);
});

test("POST /: 割り当てを追加して 201、trim と既定値補完", async () => {
  const store = fakeStore();
  const app = createLiveCommentSettingsRoutes(store);
  const res = await app.request("/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      channel: " 27 ",
      source: "nx-jikkyo",
      channelId: " jk1 ",
    }),
  });
  assert.deepStrictEqual(res.status, 201);
  const body = await res.json();
  assert.deepStrictEqual(body.channel, "27");
  assert.deepStrictEqual(body.source, "nx-jikkyo");
  assert.deepStrictEqual(body.channelId, "jk1");
  assert.deepStrictEqual(body.enabled, true);
  assert.deepStrictEqual(store.records.length, 1);
});

test("POST /: 不正な入力は 400", async () => {
  const app = createLiveCommentSettingsRoutes(fakeStore());
  const bodies = [
    {},
    { channel: "" },
    { channel: "27", source: "nicolive", channelId: "jk1" },
    { channel: "27", source: "unknown", channelId: "ch1" },
    { channel: "27", source: "nicolive", channelId: "" },
    { channel: "27", assignments: [{ source: "nicolive", channelId: "ch1" }] },
  ];
  for (const body of bodies) {
    const res = await app.request("/", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.deepStrictEqual(res.status, 400, JSON.stringify(body));
    await res.body?.cancel();
  }
});

test("POST /: 同一チャンネルでも重複登録できる (一意制約なし)", async () => {
  const store = fakeStore([mappingOf({ channel: "27" })]);
  const app = createLiveCommentSettingsRoutes(store);
  const res = await app.request("/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      channel: "27",
      source: "nicolive",
      channelId: "ch1",
    }),
  });
  assert.deepStrictEqual(res.status, 201);
  await res.body?.cancel();
  assert.deepStrictEqual(store.records.length, 2);
});

test("PUT /:id: 更新で 200、無ければ 404、不正は 400", async () => {
  const store = fakeStore([mappingOf()]);
  const app = createLiveCommentSettingsRoutes(store);

  const res = await app.request("/a", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ channel: "27", source: "nicolive", channelId: "ch1", enabled: false }),
  });
  assert.deepStrictEqual(res.status, 200);
  const body = await res.json();
  assert.deepStrictEqual(body.id, "a");
  assert.deepStrictEqual(body.enabled, false);
  assert.deepStrictEqual(body.createdAt, 1);

  const missing = await app.request("/missing", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ channel: "27", source: "nicolive", channelId: "ch1" }),
  });
  assert.deepStrictEqual(missing.status, 404);
  await missing.body?.cancel();

  const invalid = await app.request("/a", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ channel: "" }),
  });
  assert.deepStrictEqual(invalid.status, 400);
  await invalid.body?.cancel();
});

test("DELETE /:id: 削除で 204、無ければ 404", async () => {
  const app = createLiveCommentSettingsRoutes(fakeStore([mappingOf()]));
  const deleted = await app.request("/a", { method: "DELETE" });
  assert.deepStrictEqual(deleted.status, 204);
  const missing = await app.request("/a", { method: "DELETE" });
  assert.deepStrictEqual(missing.status, 404);
  await missing.body?.cancel();
});
