import { describe, expect, it } from "vitest";
import {
  keywordRulesQuery,
  liveCommentMappingsQuery,
  notificationSettingsQuery,
  recordingHistoryQuery,
} from "./queries.ts";

describe("queries", () => {
  it("key は、リテラルで書く他の route と共有するキャッシュの値のまま", () => {
    expect(keywordRulesQuery.queryKey).toEqual(["keyword-rules"]);
    expect(liveCommentMappingsQuery.queryKey).toEqual(["live-comment-settings"]);
    expect(notificationSettingsQuery.queryKey).toEqual(["notification-settings"]);
    expect(recordingHistoryQuery.queryKey).toEqual(["get", "/recording/history"]);
  });
});
