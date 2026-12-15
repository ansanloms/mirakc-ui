import assert from "node:assert/strict";
import { test } from "node:test";
import { keywordRecordingIntervalMinutesOf } from "./keyword-recording-interval.ts";

test("keywordRecordingIntervalMinutesOf: 未設定・空・数値でない・1 未満は 60", () => {
  for (const value of [undefined, "", "0", "-5", "0.5", "abc", "30abc", "Infinity"]) {
    assert.deepStrictEqual(keywordRecordingIntervalMinutesOf(value), 60, String(value));
  }
});

test("keywordRecordingIntervalMinutesOf: 1 以上の数は小数もそのまま返す", () => {
  assert.deepStrictEqual(keywordRecordingIntervalMinutesOf("30"), 30);
  assert.deepStrictEqual(keywordRecordingIntervalMinutesOf("1"), 1);
  assert.deepStrictEqual(keywordRecordingIntervalMinutesOf("1.5"), 1.5);
});

test("keywordRecordingIntervalMinutesOf: 前後の空白は無視する", () => {
  assert.deepStrictEqual(keywordRecordingIntervalMinutesOf(" 30 "), 30);
});
