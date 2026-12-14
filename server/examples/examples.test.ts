import assert from "node:assert/strict";
import { test } from "node:test";
import * as v from "valibot";
import { keywordRuleSchema, keywordRuleInputSchema } from "../lib/schemas/keyword-rules.ts";
import {
  liveCommentMappingInputSchema,
  liveCommentMappingSchema,
} from "../lib/schemas/live-comment-settings.ts";
import {
  notificationSettingsSchema,
  requestPostNotificationSettingsTestDiscordSchema,
  requestPostNotificationSettingsTestNtfySchema,
  responsePostNotificationSettingsTestDiscordSchema,
} from "../lib/schemas/notification-settings.ts";
import {
  keywordRuleExample,
  keywordRuleInputExample,
  stoppedKeywordRuleExample,
} from "./keyword-rules.ts";
import {
  liveCommentMappingExample,
  liveCommentMappingInputExample,
} from "./live-comment-settings.ts";
import {
  notificationSettingsExample,
  testDiscordExample,
  testNtfyExample,
  testSucceededExample,
} from "./notification-settings.ts";

// OpenAPI に載せる例が、対応するスキーマを通ること。
const cases: [string, v.GenericSchema, unknown][] = [
  ["keywordRule", keywordRuleSchema, keywordRuleExample],
  ["stoppedKeywordRule", keywordRuleSchema, stoppedKeywordRuleExample],
  ["keywordRuleInput", keywordRuleInputSchema, keywordRuleInputExample],
  ["liveCommentMapping", liveCommentMappingSchema, liveCommentMappingExample],
  ["liveCommentMappingInput", liveCommentMappingInputSchema, liveCommentMappingInputExample],
  ["notificationSettings", notificationSettingsSchema, notificationSettingsExample],
  ["testNtfy", requestPostNotificationSettingsTestNtfySchema, testNtfyExample],
  ["testDiscord", requestPostNotificationSettingsTestDiscordSchema, testDiscordExample],
  ["testSucceeded", responsePostNotificationSettingsTestDiscordSchema, testSucceededExample],
];

for (const [name, schema, example] of cases) {
  test(`example ${name} はスキーマを通る`, () => {
    const result = v.safeParse(schema, example);
    assert.equal(result.success, true, JSON.stringify(result.issues));
  });
}
