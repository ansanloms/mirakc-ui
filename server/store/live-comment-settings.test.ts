import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createLiveCommentMappingStore,
  type LiveCommentMappingStore,
} from "./live-comment-settings.ts";
import type { Kv } from "./kv.ts";
import type { LiveCommentMappingInput } from "../lib/live-comment-settings.ts";
import { withMemoryKv } from "../test-helpers.ts";

function input(overrides: Partial<LiveCommentMappingInput> = {}): LiveCommentMappingInput {
  return {
    channel: "27",
    source: "nx-jikkyo",
    channelId: "jk1",
    enabled: true,
    ...overrides,
  };
}

async function withStore(fn: (store: LiveCommentMappingStore, kv: Kv) => Promise<void>) {
  await withMemoryKv((kv) => fn(createLiveCommentMappingStore(kv), kv));
}

test("list: 空の KV では空配列", async () => {
  await withStore(async (store) => {
    assert.deepStrictEqual(await store.list(), []);
  });
});

test("add: 割り当てを保存し id / createdAt を採番、list は新しい順", async () => {
  await withStore(async (store) => {
    const a = await store.add(input({ channel: "27" }), 1_000);
    const b = await store.add(input({ channel: "26" }), 2_000);
    assert.deepStrictEqual(typeof a.id, "string");
    assert.deepStrictEqual(a.createdAt, 1_000);
    const list = await store.list();
    assert.deepStrictEqual(
      list.map((m) => m.channel),
      ["26", "27"],
    );
    assert.deepStrictEqual(list[0].id, b.id);
  });
});

test("update: 既存は上書き (id / createdAt 維持)、無ければ null", async () => {
  await withStore(async (store) => {
    const a = await store.add(input({ channel: "27" }), 1_000);
    const updated = await store.update(a.id, input({ channel: "27", enabled: false }));
    assert.deepStrictEqual(updated?.id, a.id);
    assert.deepStrictEqual(updated?.createdAt, 1_000);
    assert.deepStrictEqual(updated?.enabled, false);
    assert.deepStrictEqual(await store.update("missing", input()), null);
  });
});

test("remove: 削除で true、無ければ false", async () => {
  await withStore(async (store) => {
    const a = await store.add(input());
    assert.deepStrictEqual(await store.remove(a.id), true);
    assert.deepStrictEqual(await store.remove(a.id), false);
    assert.deepStrictEqual(await store.list(), []);
  });
});

test("list: 壊れた保存値は除外する", async () => {
  await withStore(async (store, kv) => {
    const a = await store.add(input());
    // prefix 配下に旧形状・壊れた値を直接置く。
    await kv.set(["settings", "live-comment", "broken"], { nicolive: [] });
    await kv.set(["settings", "live-comment", "legacy"], {
      id: crypto.randomUUID(),
      channel: "27",
      assignments: [{ source: "nicolive", channelId: "ch1" }],
      enabled: true,
      createdAt: 1,
    });
    const list = await store.list();
    assert.deepStrictEqual(
      list.map((m) => m.id),
      [a.id],
    );
  });
});
