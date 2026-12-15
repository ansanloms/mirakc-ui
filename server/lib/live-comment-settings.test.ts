import assert from "node:assert/strict";
import { test } from "node:test";
import { isLiveCommentMapping, isValidChannelId } from "./live-comment-settings.ts";

test("isValidChannelId: 取得元ごとに ID 形式が違う", () => {
  assert.deepStrictEqual(isValidChannelId("nicolive", "ch2646436"), true);
  assert.deepStrictEqual(isValidChannelId("nicolive", "jk1"), false);
  assert.deepStrictEqual(isValidChannelId("nx-jikkyo", "jk1"), true);
  assert.deepStrictEqual(isValidChannelId("nx-jikkyo", "jk211"), true);
  assert.deepStrictEqual(isValidChannelId("nx-jikkyo", "ch2646436"), false);
  assert.deepStrictEqual(isValidChannelId("nicolive", ""), false);
  assert.deepStrictEqual(isValidChannelId("nx-jikkyo", "jk"), false);
});

test("isLiveCommentMapping: 構造が合えば true、欠ければ false", () => {
  const valid = {
    id: "0f9a1b2c-3d4e-4f60-8182-93a4b5c6d7e8",
    channel: "27",
    source: "nx-jikkyo",
    channelId: "jk1",
    enabled: true,
    createdAt: 1767225600000,
  };
  assert.deepStrictEqual(isLiveCommentMapping(valid), true);
  // id 欠落
  assert.deepStrictEqual(isLiveCommentMapping({ ...valid, id: undefined }), false);
  // 旧シングルトン形状 (取得元キーの配列)
  assert.deepStrictEqual(isLiveCommentMapping({ nicolive: [], "nx-jikkyo": [] }), false);
  // 旧形状 (assignments 配列を持つ)
  const { source: _source, channelId: _channelId, ...rest } = valid;
  assert.deepStrictEqual(
    isLiveCommentMapping({ ...rest, assignments: [{ source: "nx-jikkyo", channelId: "jk1" }] }),
    false,
  );
  // id が uuid でない
  assert.deepStrictEqual(isLiveCommentMapping({ ...valid, id: "not-a-uuid" }), false);
});
