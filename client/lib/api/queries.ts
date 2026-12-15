import { queryOptions } from "@tanstack/react-query";
import { fetchKeywordRules } from "./keyword-rules.ts";
import { fetchLiveCommentMappings } from "./live-comment-settings.ts";
import { fetchNotificationSettings } from "./notification-settings.ts";
import { fetchRecordingHistory } from "./recording-history.ts";

/**
 * mirakc-ui 自身の API の取得の queryOptions。取得と invalidate で同じ key を使うための定義。
 * key の値は、リテラルで書いている他の route と同じキャッシュを共有するため変えない。
 */

export const keywordRulesQuery = queryOptions({
  queryKey: ["keyword-rules"],
  queryFn: () => fetchKeywordRules(),
});

export const liveCommentMappingsQuery = queryOptions({
  queryKey: ["live-comment-settings"],
  queryFn: () => fetchLiveCommentMappings(),
});

export const notificationSettingsQuery = queryOptions({
  queryKey: ["notification-settings"],
  queryFn: () => fetchNotificationSettings(),
});

/** mirakc の録画の履歴。key は `$api` の命名に揃えてあり、予約の取り消し後に invalidate する。 */
export const recordingHistoryQuery = queryOptions({
  queryKey: ["get", "/recording/history"],
  queryFn: () => fetchRecordingHistory(),
});
