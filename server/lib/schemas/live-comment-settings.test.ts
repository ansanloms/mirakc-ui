import assert from "node:assert/strict";
import { test } from "node:test";
import * as v from "valibot";
import { issueMessage } from "./common.ts";
import {
  duplicateAssignments,
  liveCommentMappingInputSchema,
  requestPostLiveCommentSettingsSchema,
} from "./live-comment-settings.ts";

const pathString = (issue: { path?: readonly { key: unknown }[] }) =>
  issue.path?.map((p) => String(p.key)).join(".");

test("liveCommentMappingInputSchema: channel と channelId を trim する", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "  27 ",
    assignments: [{ source: "nicolive", channelId: " ch2646436 " }],
  });
  assert.ok(result.success);
  assert.equal(result.output.channel, "27");
  assert.deepEqual(result.output.assignments, [{ source: "nicolive", channelId: "ch2646436" }]);
});

test("liveCommentMappingInputSchema: 空の channel は path channel", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, { channel: "  " });
  assert.ok(!result.success);
  assert.equal(issueMessage(result.issues), "channel: must be a non-empty string");
});

test("liveCommentMappingInputSchema: 取得元ごとの ID 形式違反は path assignments.<n>.channelId", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "27",
    assignments: [
      { source: "nicolive", channelId: "ch1" },
      { source: "nx-jikkyo", channelId: "ch2646436" },
    ],
  });
  assert.ok(!result.success);
  assert.equal(pathString(result.issues[0]), "assignments.1.channelId");
  assert.equal(result.issues.length, 1);
  assert.match(issueMessage(result.issues), /nx-jikkyo: ch2646436/);
});

test("liveCommentMappingInputSchema: 空の channelId は形式違反", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "27",
    assignments: [{ source: "nicolive", channelId: "  " }],
  });
  assert.ok(!result.success);
  assert.equal(pathString(result.issues[0]), "assignments.0.channelId");
});

test("liveCommentMappingInputSchema: (取得元, ID) の重複は path assignments", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "27",
    assignments: [
      { source: "nicolive", channelId: "ch1" },
      { source: "nicolive", channelId: " ch1 " },
    ],
  });
  assert.ok(!result.success);
  assert.equal(pathString(result.issues[0]), "assignments");
  assert.equal(issueMessage(result.issues), "assignments: duplicate assignment for nicolive: ch1");
});

test("liveCommentMappingInputSchema: 取得元違いの同 ID と割り当て 0 件は通る", () => {
  assert.ok(
    v.safeParse(liveCommentMappingInputSchema, {
      channel: "27",
      assignments: [
        { source: "nicolive", channelId: "ch1" },
        { source: "nx-jikkyo", channelId: "jk1" },
      ],
    }).success,
  );
  assert.ok(v.safeParse(liveCommentMappingInputSchema, { channel: "27", assignments: [] }).success);
});

test("requestPostLiveCommentSettingsSchema: intersect で包んでも検証と trim が効く", () => {
  assert.ok(!v.safeParse(requestPostLiveCommentSettingsSchema, { channel: " " }).success);
  const ok = v.safeParse(requestPostLiveCommentSettingsSchema, { channel: " 27 " });
  assert.ok(ok.success);
  assert.equal(ok.output.channel, "27");
});

test("duplicateAssignments: 重複した (取得元, ID) の割り当てをすべて返す", () => {
  const a = { source: "nicolive", channelId: "ch1" } as const;
  const b = { source: "nx-jikkyo", channelId: "jk1" } as const;
  const c = { source: "nx-jikkyo", channelId: "jk2" } as const;
  assert.deepEqual(duplicateAssignments([a, b, c]), []);
  assert.deepEqual(duplicateAssignments([a, b, { ...a }, c, { ...a }]), [a, { ...a }, { ...a }]);
  assert.deepEqual(duplicateAssignments([]), []);
});

test("liveCommentMappingInputSchema: assignments / enabled は省略可で既定値になる", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, { channel: "BS15_0" });
  assert.ok(result.success);
  assert.deepEqual(result.output, { channel: "BS15_0", assignments: [], enabled: true });
});

test("liveCommentMappingInputSchema: enabled を保持する", () => {
  const result = v.safeParse(liveCommentMappingInputSchema, {
    channel: "27",
    assignments: [{ source: "nx-jikkyo", channelId: "jk1" }],
    enabled: false,
  });
  assert.ok(result.success);
  assert.equal(result.output.enabled, false);
});

test("liveCommentMappingInputSchema: channel は必須", () => {
  assert.ok(!v.safeParse(liveCommentMappingInputSchema, {}).success);
  assert.ok(!v.safeParse(liveCommentMappingInputSchema, { channel: "" }).success);
});

test("liveCommentMappingInputSchema: nicolive に jk 形式の ID は不可", () => {
  assert.ok(
    !v.safeParse(liveCommentMappingInputSchema, {
      channel: "27",
      assignments: [{ source: "nicolive", channelId: "jk1" }],
    }).success,
  );
});

test("liveCommentMappingInputSchema: 未知の取得元は不可 (enum 検証)", () => {
  assert.ok(
    !v.safeParse(liveCommentMappingInputSchema, {
      channel: "27",
      assignments: [{ source: "unknown", channelId: "ch1" }],
    }).success,
  );
});
