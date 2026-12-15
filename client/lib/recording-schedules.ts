import type { components } from "./api/schema.d.ts";
import { t } from "../locales/i18n.ts";

type Schedule = components["schemas"]["WebRecordingSchedule"];

/** 「終了」の節に出す状態。 */
export const FINISHED_STATES: readonly Schedule["state"][] = ["finished", "failed"];

/**
 * 「終了」の一覧を作る。予約と履歴のどちらも finished・failed だけを対象にし、同じ番組
 * (`program.id`) は 1 つにまとめる (履歴を優先)。並びは番組の開始が新しい順。
 */
export function mergeFinished(schedules: Schedule[], history: Schedule[] = []): Schedule[] {
  const byProgram = new Map<number, Schedule>();
  for (const s of schedules) {
    if (FINISHED_STATES.includes(s.state)) {
      byProgram.set(s.program.id, s);
    }
  }
  for (const s of history) {
    if (FINISHED_STATES.includes(s.state)) {
      byProgram.set(s.program.id, s);
    }
  }
  return [...byProgram.values()].sort((a, b) => b.program.startAt - a.program.startAt);
}

/**
 * 番組表へ渡す一覧を作る。予約の一覧のうち finished・failed 以外はそのまま、finished・failed は
 * `mergeFinished` の結果にする。同じ番組 (`program.id`) が今の予約にもあれば、今の予約を優先し、
 * 履歴由来の finished・failed は除く。
 */
export function mergeForProgramTable(schedules: Schedule[], history: Schedule[] = []): Schedule[] {
  const current = schedules.filter((s) => !FINISHED_STATES.includes(s.state));
  const currentIds = new Set(current.map((s) => s.program.id));
  return [
    ...current,
    ...mergeFinished(schedules, history).filter((s) => !currentIds.has(s.program.id)),
  ];
}

/** 文言を持つ失敗の種類。生成済みの型に無い program-ended を含むため、文字列で扱う。 */
const FAILED_REASON_TYPES: readonly string[] = [
  "start-recording-failed",
  "io-error",
  "pipeline-error",
  "need-rescheduling",
  "program-ended",
  "schedule-expired",
  "removed-from-epg",
];

/** 失敗の理由の文言。理由が無い、または種類が未知なら undefined。 */
export function failedReasonText(reason: { type: string } | null | undefined): string | undefined {
  if (!reason || !FAILED_REASON_TYPES.includes(reason.type)) {
    return undefined;
  }
  return t(`recordings.failedReason.${reason.type}`);
}
