/**
 * 番組イベント (予約の登録・削除、録画の開始・終了・失敗) の通知の配線。
 * 通知設定は送信のたびに `getSettings` で読み直すため、保存後の反映に再起動は不要。
 */

import { hasEnabledDestination, type NotificationEventKey } from "./notification-settings.ts";
import type { NotificationSettings } from "./notification-settings.ts";
import type { NotificationPayload } from "./notification.ts";
import type { RecordingEventKind } from "./mirakc-events.ts";
import type { ProgramInfo } from "./mirakc.ts";
import { notifyProgramEvent } from "./program-notification.ts";

export type ProgramEventNotifierDeps = {
  /** mirakc の Web API のベース URL (mirakcApiUrlOf で構築)。 */
  apiUrl: string;
  timeZone: string;
  /** 通知設定の読み取り。呼ぶたびに最新を返す。 */
  getSettings: () => Promise<NotificationSettings>;
  /** Discord への送信。成功すれば true。 */
  sendDiscord: (
    target: { webhookUrl: string },
    notification: NotificationPayload,
  ) => Promise<boolean>;
  fetchFn?: typeof fetch;
};

const TOGGLE_OF: Record<RecordingEventKind, NotificationEventKey> = {
  started: "onStart",
  stopped: "onEnd",
  failed: "onFail",
};

export function createProgramEventNotifier(deps: ProgramEventNotifierDeps) {
  /** 対応トグルが有効なとき、Discord へ送信する。送信に成功すれば true。 */
  const notifyIfEnabled = async (
    key: NotificationEventKey,
    notification: NotificationPayload,
  ): Promise<boolean> => {
    const settings = await deps.getSettings();
    if (!hasEnabledDestination(settings, key)) {
      return false;
    }
    return deps.sendDiscord({ webhookUrl: settings.discordWebhookUrl }, notification);
  };

  const notifyProgram = (
    key: NotificationEventKey,
    event: Parameters<typeof notifyProgramEvent>[1],
  ) =>
    notifyProgramEvent(
      {
        apiUrl: deps.apiUrl,
        notify: (n) => notifyIfEnabled(key, n),
        timeZone: deps.timeZone,
        fetchFn: deps.fetchFn,
      },
      event,
    );

  return {
    notifyIfEnabled,

    /** 予約の登録の通知。失敗は握ってログに出す。 */
    onScheduleCreated: async (schedule: { program: ProgramInfo & { id: number } }) => {
      try {
        await notifyProgram("onSchedule", {
          key: "scheduled",
          programId: schedule.program.id,
          program: schedule.program,
        });
      } catch (e) {
        console.error("[main] schedule notification failed:", e);
      }
    },

    /** 予約の削除の通知。失敗は握ってログに出す。 */
    onScheduleRemoved: async (programId: number) => {
      try {
        await notifyProgram("onRemove", { key: "unscheduled", programId });
      } catch (e) {
        console.error("[main] unschedule notification failed:", e);
      }
    },

    /**
     * 録画イベントの通知。通知が無効 (トグル OFF か妥当な通知先なし) なら、
     * 無駄な番組情報の取得を避けて先に抜ける。失敗は呼び出し元へ伝える。
     */
    onRecordingEvent: async (recording: { kind: RecordingEventKind; programId: number }) => {
      const key = TOGGLE_OF[recording.kind];
      const settings = await deps.getSettings();
      if (!hasEnabledDestination(settings, key)) {
        return;
      }
      await notifyProgram(key, { key: recording.kind, programId: recording.programId });
    },
  };
}
