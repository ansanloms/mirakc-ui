import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import type { MirakcProxyOptions } from "./routes/mirakc.ts";
import { createNicoliveSource } from "./lib/comments/sources/nicolive.ts";
import { createNxJikkyoSource } from "./lib/comments/sources/nx-jikkyo.ts";
import { createChannelIdResolver } from "./lib/live-comment-channel.ts";
import { createKv } from "./store/kv.ts";
import { createKeywordRuleStore } from "./store/keyword-rules.ts";
import { createNotificationSettingsStore } from "./store/notification-settings.ts";
import { createLiveCommentMappingStore } from "./store/live-comment-settings.ts";
import type { NotificationPayload } from "./lib/notification.ts";
import { sendDiscord } from "./lib/discord.ts";
import { recordingEventOf, subscribeMirakcEvents } from "./lib/mirakc-events.ts";
import { createProgramEventNotifier } from "./lib/program-event-notifier.ts";
import { keywordRecordingIntervalMinutesOf } from "./lib/keyword-recording-interval.ts";
import { currentTimeZone } from "./lib/datetime.ts";
import { type KeywordRecordingJob, startKeywordRecordingJob } from "./lib/keyword-recorder.ts";
import { apiPortOf } from "./lib/api-port.ts";
import { mirakcApiUrlOf, mirakcEventsUrlOf } from "./lib/mirakc.ts";
import { t } from "./locales/i18n.ts";

// 設定系データの永続化先 (SQLite、${DATA_DIR:-./data}/settings.sqlite3)。
// 1 接続を全 store で共有する。
const kv = createKv();
const keywordRuleStore = createKeywordRuleStore(kv);
const notificationSettingsStore = createNotificationSettingsStore(kv);
const liveCommentSettingsStore = createLiveCommentMappingStore(kv);

// 空文字は未設定として扱う。空文字が届くのは `docker run -e MIRAKC_URL=` や、空の値を export しての起動 (compose は `${MIRAKC_URL:?...}` で起動前に弾く)。
const mirakcUrl = process.env.MIRAKC_URL || undefined;
const apiUrl = mirakcUrl === undefined ? undefined : mirakcApiUrlOf(mirakcUrl);

// 日付表示のタイムゾーン。プロセスの TZ 環境変数を反映する (未設定なら
// 実行環境の既定で、Docker では UTC)。サーバの録画通知・録画ファイル名の整形が
// この 1 つの値に依存する (クライアントの日時表示はブラウザのローカル TZ で別管理)。
const timeZone = currentTimeZone();

// キーワード自動録画ジョブ。ルート定義より後 (MIRAKC_URL がある場合のみ)
// に生成されるため、ルートのフックからは nullable 経由で参照する。
let recordingJob: KeywordRecordingJob | null = null;

// 通知の組み立て。設定は送信のたびに KV から読み直すため、保存後の反映に再起動は不要。
// apiUrl が無い (MIRAKC_URL 未設定) ときは通知しない。
const notifier =
  apiUrl === undefined
    ? null
    : createProgramEventNotifier({
        apiUrl,
        timeZone,
        getSettings: () => notificationSettingsStore.get(),
        sendDiscord,
      });

// --- API ---
// mirakc プロキシ。予約の登録・削除 (UI からの手動操作) をフックで検知して
// 通知につなげる (mirakc には対応する SSE イベントが無い)。
// MIRAKC_URL が無ければプロキシは全リクエストを弾くので、フックは呼ばれない。
const mirakcProxy: MirakcProxyOptions = {
  mirakcUrl,
  hooks:
    notifier === null
      ? {}
      : {
          onScheduleCreated: notifier.onScheduleCreated,
          onScheduleRemoved: notifier.onScheduleRemoved,
        },
};
// 通知設定のテスト送信。
const testNotification = (): NotificationPayload => ({
  title: t("notification.test.title"),
  message: t("notification.test.message"),
});
// 実況コメントの SSE 中継 (視聴画面の実況タブ)。チャンネル ID は設定 (/settings) の対応付けから引く。
const resolveChannelId = createChannelIdResolver({
  listMappings: () => liveCommentSettingsStore.list(),
});
const app = createApp({
  mirakcProxy,
  keywordRules: keywordRuleStore,
  // ルールの登録・更新でジョブを再実行する (debounce 経由なので連続編集も 1 回に畳まれる)。
  keywordRulesHooks: { onChanged: () => recordingJob?.trigger() },
  notificationSettings: notificationSettingsStore,
  notificationTestSender: {
    sendTestDiscord: (target) => sendDiscord(target, testNotification()),
  },
  liveCommentSettings: liveCommentSettingsStore,
  comments: {
    mirakcApiUrl: apiUrl,
    sources: [
      createNicoliveSource({ resolveChannelId: resolveChannelId("nicolive") }),
      createNxJikkyoSource({ resolveChannelId: resolveChannelId("nx-jikkyo") }),
    ],
  },
  transcode: { mirakcApiUrl: apiUrl },
});

// --- バックグラウンドジョブ ---
// キーワード自動録画と、mirakc の /events (SSE) 購読による録画開始/終了/
// 失敗の通知。ジョブは EPG 更新 (epg.programs-updated) を主トリガにし、
// 定期実行 (setInterval) は SSE が長期間切れた場合のフォールバック。
if (mirakcUrl !== undefined && apiUrl !== undefined && notifier !== null) {
  // キーワード自動録画ジョブ。予約の登録は通知設定に関係なく実行する。
  const intervalMinutes = keywordRecordingIntervalMinutesOf(
    process.env.KEYWORD_RECORDING_INTERVAL_MINUTES,
  );
  recordingJob = startKeywordRecordingJob(
    {
      mirakcApiUrl: apiUrl,
      listRules: () => keywordRuleStore.list(),
      notify: (n) => notifier.notifyIfEnabled("onSchedule", n),
      timeZone,
    },
    { intervalMs: intervalMinutes * 60_000 },
  );
  const job = recordingJob;

  // 録画イベントの通知の出し分けは notifier.onRecordingEvent が行う。
  subscribeMirakcEvents({
    eventsUrl: mirakcEventsUrlOf(mirakcUrl),
    onEvent: async (event) => {
      // EPG 更新でキーワード録画を都度実行する。イベントはサービス単位で
      // バーストし、接続直後にも全サービス分のスナップショットが届くため、
      // trigger 側の debounce で 1 回の実行に畳まれる。
      if (event.event === "epg.programs-updated") {
        job.trigger();
        return;
      }

      const recording = recordingEventOf(event);
      if (recording === null) {
        return;
      }
      await notifier.onRecordingEvent(recording);
    },
  });
} else {
  console.error("[main] MIRAKC_URL is not set; keyword recording and notifications are disabled");
}

export default app;

// `node server/main.ts` で直接起動したときだけ listen する (import しただけでは
// listen しない)。
if (import.meta.main) {
  const port = apiPortOf(process.env.API_PORT);
  const server = serve({ fetch: app.fetch, port }, (info) => {
    console.error(`[main] listening on port ${info.port}`);
  });

  // SIGTERM / SIGINT で listen を止め、KV を閉じて終了する。SSE や
  // トランスコードの応答は長時間続くため、接続を明示的に切る。バックグラウンド
  // ジョブのタイマー等でイベントループが残るので、最後は process.exit で抜ける。
  let shuttingDown = false;
  const shutdown = (signal: NodeJS.Signals) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    console.error(`[main] ${signal} received, shutting down`);
    // 終了処理が詰まっても 5 秒で抜ける。
    setTimeout(() => process.exit(1), 5000).unref();
    server.close(() => {
      kv.close().finally(() => process.exit(0));
    });
    if ("closeAllConnections" in server) {
      server.closeAllConnections();
    }
  };
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}
