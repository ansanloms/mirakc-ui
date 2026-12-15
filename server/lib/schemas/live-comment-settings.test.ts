import assert from "node:assert/strict";
import { test } from "node:test";
import * as v from "valibot";
import { issueMessage } from "./common.ts";
import {
  liveCommentMappingInputSchema,
  requestPostLiveCommentSettingsSchema,
} from "./live-comment-settings.ts";

const pathString = (issue: { path?: readonly { key: unknown }[] }) =>
  issue.path?.map((p) => String(p.key)).join(".");

test("liveCommentMappingInputSchema: channel と channelId を trim する", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "  27 ",
    source: "nicolive",
    channelId: " ch2646436 ",
  });
  assert.ok(result.success);
  assert.equal(result.output.channel, "27");
  assert.equal(result.output.channelId, "ch2646436");
});

test("liveCommentMappingInputSchema: 空の channel は path channel", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "  ",
    source: "nicolive",
    channelId: "ch1",
  });
  assert.ok(!result.success);
  assert.equal(issueMessage(result.issues), "channel: must be a non-empty string");
});

test("liveCommentMappingInputSchema: 取得元ごとの ID 形式違反は path channelId", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "27",
    source: "nx-jikkyo",
    channelId: "ch2646436",
  });
  assert.ok(!result.success);
  assert.equal(pathString(result.issues[0]), "channelId");
  assert.equal(result.issues.length, 1);
  assert.match(issueMessage(result.issues), /nx-jikkyo: ch2646436/);
});

test("liveCommentMappingInputSchema: 空の channelId は形式違反", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "27",
    source: "nicolive",
    channelId: "  ",
  });
  assert.ok(!result.success);
  assert.equal(pathString(result.issues[0]), "channelId");
});

test("requestPostLiveCommentSettingsSchema: intersect で包んでも検証と trim が効く", () => {
  const base = { source: "nicolive", channelId: "ch1" };
  assert.ok(!v.safeParse(requestPostLiveCommentSettingsSchema, { ...base, channel: " " }).success);
  const ok = v.safeParse(requestPostLiveCommentSettingsSchema, { ...base, channel: " 27 " });
  assert.ok(ok.success);
  assert.equal(ok.output.channel, "27");
});

test("liveCommentMappingInputSchema: enabled は省略可で既定値になる", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "BS15_0",
    source: "nicolive",
    channelId: "ch1",
  });
  assert.ok(result.success);
  assert.deepEqual(result.output, {
    channel: "BS15_0",
    source: "nicolive",
    channelId: "ch1",
    enabled: true,
  });
});

test("liveCommentMappingInputSchema: enabled を保持する", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "27",
    source: "nx-jikkyo",
    channelId: "jk1",
    enabled: false,
  });
  assert.ok(result.success);
  assert.equal(result.output.enabled, false);
});

test("liveCommentMappingInputSchema: channel・source・channelId は必須", () => {
  assert.ok(!v.safeParse(liveCommentMappingInputSchema, {}).success);
  assert.ok(
    !v.safeParse(liveCommentMappingInputSchema, {
      channel: "",
      source: "nicolive",
      channelId: "ch1",
    }).success,
  );
  assert.ok(!v.safeParse(liveCommentMappingInputSchema, { channel: "27" }).success);
});

test("liveCommentMappingInputSchema: nicolive に jk 形式の ID は不可", () => {
  assert.ok(
    !v.safeParse(liveCommentMappingInputSchema, {
      channel: "27",
      source: "nicolive",
      channelId: "jk1",
    }).success,
  );
});

test("liveCommentMappingInputSchema: 未知の取得元は不可 (enum 検証)", () => {
  assert.ok(
    !v.safeParse(liveCommentMappingInputSchema, {
      channel: "27",
      source: "unknown",
      channelId: "ch1",
    }).success,
  );
});
