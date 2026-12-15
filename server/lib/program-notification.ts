/**
 * 番組イベント (録画の登録 / 開始 / 終了 / 失敗 / 削除) と、キーワード録画の
 * 登録通知の文面の組み立て。
 */

import type { NotificationPayload } from "./notification.ts";
import { formatDisplayDateTime, formatDisplayTime } from "./datetime.ts";
import { fetchMirakcJson, MirakcHttpError, type ProgramInfo, type ServiceLike } from "./mirakc.ts";
import type { RecordingEventKind } from "./mirakc-events.ts";
import { t } from "../locales/i18n.ts";

export type RecordingEventNotifierDeps = {
  /** mirakc の Web API のベース URL (mirakcApiUrlOf で構築)。 */
  apiUrl: string;
  notify: (notification: NotificationPayload) => Promise<unknown>;
  fetchFn?: typeof fetch;
  timeZone: string;
};

/**
 * 通知対象の番組イベント。SSE 由来 (started / stopped / failed) に加え、
 * 予約の登録 (scheduled) / 削除 (unscheduled) を含む。
 */
export type ProgramEventKey = RecordingEventKind | "scheduled" | "unscheduled";

// Discord の embed の色 (10 進)。表示文言ではないので code 側に置く。
// 緑=開始/終了、赤=失敗、青=登録、灰=削除。
const EVENT_COLORS: Record<ProgramEventKey, number> = {
  started: 0x57f287,
  stopped: 0x57f287,
  failed: 0xed4245,
  scheduled: 0x5865f2,
  unscheduled: 0x99aab5,
};

/** 番組の属するサービス名を `GET /services` から引く。取れなければ null。 */
async function resolveServiceName(
  fetchFn: typeof fetch,
  apiUrl: string,
  program: ProgramInfo,
): Promise<string | null> {
  if (program.networkId === undefined || program.serviceId === undefined) {
    return null;
  }
  try {
    const services = await fetchMirakcJson<Pick<ServiceLike, "networkId" | "serviceId" | "name">[]>(
      fetchFn,
      `${apiUrl}/services`,
    );
    return (
      services.find(
        (service) =>
          service.networkId === program.networkId && service.serviceId === program.serviceId,
      )?.name ?? null
    );
  } catch (e) {
    if (!(e instanceof MirakcHttpError)) {
      console.error("[mirakc-events] failed to fetch services:", e);
    }
    return null;
  }
}

/** 通知の本文。null の行は飛ばして改行でつなぐ。 */
export function joinMessageLines(lines: (string | null)[]): string {
  return lines.filter((line): line is string => line !== null).join("\n");
}

/** 放送時間の表示 (開始日時 〜 終了時刻)。開始時刻が無ければ null。 */
export function airtimeOf(program: ProgramInfo, timeZone: string): string | null {
  if (typeof program.startAt !== "number") {
    return null;
  }
  if (typeof program.duration !== "number") {
    return t("notification.recording.startedAt", {
      datetime: formatDisplayDateTime(program.startAt, timeZone),
    });
  }
  return t("notification.recording.airtime", {
    start: formatDisplayDateTime(program.startAt, timeZone),
    end: formatDisplayTime(program.startAt + program.duration, timeZone),
  });
}

/**
 * 番組イベント (録画の登録 / 開始 / 終了 / 失敗 / 削除) を通知する。
 * 番組情報は `program` を渡されればそれを使い、無ければ
 * `GET /programs/{id}` で引く。チャンネル名は `GET /services` で解決する。
 * 番組情報が取れなくても programId だけで通知は出す
 * (通知の取りこぼしを優先して避ける)。
 */
export async function notifyProgramEvent(
  deps: RecordingEventNotifierDeps,
  event: { key: ProgramEventKey; programId: number; program?: ProgramInfo },
): Promise<void> {
  const fetchFn = deps.fetchFn ?? fetch;
  const apiUrl = deps.apiUrl.replace(/\/$/, "");

  let program: ProgramInfo | null = event.program ?? null;
  if (program === null) {
    try {
      program = await fetchMirakcJson<ProgramInfo>(
        fetchFn,
        `${apiUrl}/programs/${event.programId}`,
      );
    } catch (e) {
      if (!(e instanceof MirakcHttpError)) {
        console.error("[mirakc-events] failed to fetch program:", e);
      }
    }
  }

  const name =
    program?.name ?? t("notification.recording.fallbackName", { programId: event.programId });
  const serviceName = program === null ? null : await resolveServiceName(fetchFn, apiUrl, program);
  const airtime = program === null ? null : airtimeOf(program, deps.timeZone);

  const message = joinMessageLines([
    t(`notification.recording.${event.key}.message`),
    serviceName,
    airtime,
  ]);

  await deps.notify({
    title: t(`notification.recording.${event.key}.title`, { name }),
    message,
    color: EVENT_COLORS[event.key],
  });
}
