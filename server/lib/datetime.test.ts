import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDisplayDateTime, formatDisplayTime, formatYmdHms, nowEpochMs } from "./datetime.ts";

// 2026-01-02T03:04:05+09:00
const epochMs = Temporal.Instant.from("2026-01-01T18:04:05Z").epochMilliseconds;

test("formatYmdHms: ゼロ埋めの YYYYMMDDhhmmss を返す", () => {
  assert.deepStrictEqual(formatYmdHms(epochMs, "Asia/Tokyo"), "20260102030405");
});

test("formatDisplayDateTime: 人間可読の日時を返す", () => {
  assert.deepStrictEqual(formatDisplayDateTime(epochMs, "Asia/Tokyo"), "2026/01/02 03:04");
});

test("formatDisplayTime: 時刻のみを返す", () => {
  assert.deepStrictEqual(formatDisplayTime(epochMs, "Asia/Tokyo"), "03:04");
});

test("nowEpochMs: 現在時刻の epoch ミリ秒を返す", () => {
  const before = Temporal.Now.instant().epochMilliseconds;
  const now = nowEpochMs();
  const after = Temporal.Now.instant().epochMilliseconds;
  assert.ok(before <= now && now <= after);
});
