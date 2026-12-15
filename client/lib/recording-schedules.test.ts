import { describe, expect, it } from "vitest";
import { failedReasonText, mergeFinished, mergeForProgramTable } from "./recording-schedules.ts";
import { buildRecordingSchedules } from "./fixtures.ts";
import { t } from "../locales/i18n.ts";

const now = Temporal.Instant.from("2026-06-10T12:00:00Z").epochMilliseconds;
const schedules = buildRecordingSchedules(now);
const finished = schedules.find((s) => s.state === "finished")!;
const failed = schedules.find((s) => s.state === "failed")!;
const upcoming = schedules.find((s) => s.state === "scheduled")!;

describe("mergeFinished", () => {
  it("履歴が無ければ finished・failed だけを新しい順に返す", () => {
    expect(mergeFinished(schedules).map((s) => s.program.id)).toEqual([
      finished.program.id,
      failed.program.id,
    ]);
  });

  it("履歴を足し、新しい順に並べる", () => {
    const older = {
      ...failed,
      program: { ...failed.program, id: 1, startAt: failed.program.startAt - 1000 },
    };
    const newer = { ...failed, program: { ...failed.program, id: 2, startAt: now } };
    expect(mergeFinished(schedules, [older, newer]).map((s) => s.program.id)).toEqual([
      2,
      finished.program.id,
      failed.program.id,
      1,
    ]);
  });

  it("同じ番組は 1 つにまとめ、履歴を優先する", () => {
    const fromHistory = { ...failed, state: "finished" as const };
    const result = mergeFinished(schedules, [fromHistory]);
    expect(result).toHaveLength(2);
    expect(result.find((s) => s.program.id === failed.program.id)).toBe(fromHistory);
  });

  it("予約側も履歴側も finished・failed 以外は含めない", () => {
    expect(mergeFinished([upcoming], [])).toEqual([]);
    expect(mergeFinished([], [upcoming])).toEqual([]);
    expect(mergeFinished([upcoming], [finished])).toEqual([finished]);
  });

  it("履歴の scheduled・recording は、同じ番組の予約側の finished を隠さない", () => {
    const history = [
      { ...finished, state: "scheduled" as const },
      { ...failed, state: "recording" as const },
    ];
    expect(mergeFinished(schedules, history)).toEqual(mergeFinished(schedules));
  });
});

describe("failedReasonText", () => {
  it.each([
    "start-recording-failed",
    "io-error",
    "pipeline-error",
    "need-rescheduling",
    "program-ended",
    "schedule-expired",
    "removed-from-epg",
  ])("%s は文言を返す", (type) => {
    expect(failedReasonText({ type })).toBe(t(`recordings.failedReason.${type}`));
    expect(failedReasonText({ type })).not.toContain("recordings.failedReason");
  });

  it("理由が無い、または未知の種類なら undefined", () => {
    expect(failedReasonText(undefined)).toBeUndefined();
    expect(failedReasonText(null)).toBeUndefined();
    expect(failedReasonText({ type: "unknown" })).toBeUndefined();
  });
});

describe("mergeForProgramTable", () => {
  const rescheduled = { ...upcoming, program: { ...failed.program } };

  it("今の予約だけなら、finished・failed も含めてそのまま使う", () => {
    expect(mergeForProgramTable([upcoming, finished]).map((s) => [s.program.id, s.state])).toEqual([
      [upcoming.program.id, upcoming.state],
      [finished.program.id, "finished"],
    ]);
  });

  it("履歴だけの finished・failed を足す", () => {
    const result = mergeForProgramTable([upcoming], [failed]);
    expect(result.map((s) => s.program.id)).toEqual([upcoming.program.id, failed.program.id]);
  });

  it("同じ番組が今の予約と履歴の両方にあれば、今の予約が残り履歴の failed は消える", () => {
    const result = mergeForProgramTable([rescheduled], [failed]);
    expect(result.map((s) => [s.program.id, s.state])).toEqual([
      [failed.program.id, rescheduled.state],
    ]);
  });

  it("予約の一覧の finished と履歴の finished が同じ番組なら 1 つになる", () => {
    const result = mergeForProgramTable([finished], [finished]);
    expect(result.map((s) => s.program.id)).toEqual([finished.program.id]);
  });

  it("履歴が undefined でも動く", () => {
    expect(mergeForProgramTable([upcoming], undefined)).toEqual([upcoming]);
  });
});
