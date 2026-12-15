import assert from "node:assert/strict";
import { test } from "node:test";
import type { CommentTarget } from "./comments/types.ts";
import type { LiveCommentMapping } from "./live-comment-settings.ts";
import { createChannelIdResolver } from "./live-comment-channel.ts";

const mapping = (
  channel: string,
  enabled: boolean,
  assignments: LiveCommentMapping["assignments"],
): LiveCommentMapping => ({
  id: crypto.randomUUID(),
  channel,
  enabled,
  assignments,
  createdAt: 0,
});

const target = (channel: string | undefined): CommentTarget => ({
  id: 1,
  networkId: 1,
  serviceId: 1,
  channel,
});

test("createChannelIdResolver: channel が無ければ KV を読まず null", async () => {
  let reads = 0;
  const resolve = createChannelIdResolver({
    listMappings: () => {
      reads++;
      return Promise.resolve([]);
    },
  });
  assert.deepStrictEqual(await resolve("nicolive")(target(undefined)), null);
  assert.deepStrictEqual(reads, 0);
});

test("createChannelIdResolver: 無効・別チャンネル・別取得元は飛ばし、最初の有効な割り当てを返す", async () => {
  const resolve = createChannelIdResolver({
    listMappings: () =>
      Promise.resolve([
        mapping("27", false, [{ source: "nicolive", channelId: "ch1" }]),
        mapping("28", true, [{ source: "nicolive", channelId: "ch2" }]),
        mapping("27", true, [{ source: "nx-jikkyo", channelId: "jk1" }]),
        mapping("27", true, [{ source: "nicolive", channelId: "ch3" }]),
        mapping("27", true, [{ source: "nicolive", channelId: "ch4" }]),
      ]),
  });
  assert.deepStrictEqual(await resolve("nicolive")(target("27")), "ch3");
  assert.deepStrictEqual(await resolve("nx-jikkyo")(target("27")), "jk1");
  assert.deepStrictEqual(await resolve("nicolive")(target("99")), null);
});

test("createChannelIdResolver: 解決のたびに listMappings を読み直す", async () => {
  let list: LiveCommentMapping[] = [];
  const resolve = createChannelIdResolver({ listMappings: () => Promise.resolve(list) });
  assert.deepStrictEqual(await resolve("nicolive")(target("27")), null);
  list = [mapping("27", true, [{ source: "nicolive", channelId: "ch1" }])];
  assert.deepStrictEqual(await resolve("nicolive")(target("27")), "ch1");
});
