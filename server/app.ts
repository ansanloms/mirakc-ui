import { Hono } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";
import { createMirakcProxy, type MirakcProxyOptions } from "./routes/mirakc.ts";
import { createTranscodeRoutes, type TranscodeRouteDeps } from "./routes/transcode.ts";
import {
  createKeywordRulesRoutes,
  type KeywordRuleStoreLike,
  type KeywordRulesHooks,
} from "./routes/keyword-rules.ts";
import {
  createNotificationSettingsRoutes,
  type NotificationSettingsStoreLike,
  type NotificationTestSender,
} from "./routes/notification-settings.ts";
import {
  createLiveCommentSettingsRoutes,
  type LiveCommentMappingStoreLike,
} from "./routes/live-comment-settings.ts";
import { type CommentsRouteDeps, createCommentsRoutes } from "./routes/comments.ts";

/** app の組み立てに要る依存。createApp は env を読まず、KV も作らない。 */
export type AppDeps = {
  mirakcProxy: MirakcProxyOptions;
  keywordRules: KeywordRuleStoreLike;
  keywordRulesHooks?: KeywordRulesHooks;
  notificationSettings: NotificationSettingsStoreLike;
  notificationTestSender: NotificationTestSender;
  liveCommentSettings: LiveCommentMappingStoreLike;
  comments: CommentsRouteDeps;
  transcode: TranscodeRouteDeps;
  /** SPA の静的配信元 (Vite のビルド成果物)。既定は ./client/dist。 */
  staticRoot?: string;
};

/**
 * サーバ本体の app。route の登録順と mount パスが挙動を決める (/api/mirakc が先、
 * 静的配信が最後)。戻り値の型は書かない (AppType の route 型が空になる)。
 */
export function createApp(deps: AppDeps) {
  const staticRoot = deps.staticRoot ?? "./client/dist";
  return (
    new Hono()
      // mirakc バックエンドへのプロキシ。OpenAPI には出さない。
      .route("/api/mirakc", createMirakcProxy(deps.mirakcProxy))
      // ライブ視聴のトランスコード配信 (mirakc → tsreadex → ffmpeg → MPEG-TS)。
      .route("/api/transcode", createTranscodeRoutes(deps.transcode))
      // キーワード自動録画ルールの CRUD。
      .route(
        "/api/keyword-rules",
        createKeywordRulesRoutes(deps.keywordRules, deps.keywordRulesHooks),
      )
      // 通知設定 (取得・保存・テスト送信)。
      .route(
        "/api/notification-settings",
        createNotificationSettingsRoutes(deps.notificationSettings, deps.notificationTestSender),
      )
      // 実況コメントの SSE 中継。
      .route("/api/comments", createCommentsRoutes(deps.comments))
      // 実況コメントのチャンネル割り当ての設定 (id レベル CRUD)。
      .route(
        "/api/live-comment-settings",
        createLiveCommentSettingsRoutes(deps.liveCommentSettings),
      )
      // 静的配信 (本番)。開発時は Vite dev server が UI を担い、/api/* だけがこの app にプロキシされる。
      .use("/*", serveStatic({ root: staticRoot }))
      // SPA フォールバック: 未知のパスは index.html を返してクライアントルーターに委ねる。
      .get("/*", serveStatic({ path: `${staticRoot}/index.html` }))
  );
}
