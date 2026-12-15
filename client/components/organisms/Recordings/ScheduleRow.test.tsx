import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import RecordingScheduleRow from "./ScheduleRow.tsx";
import { buildRecordingSchedules, sampleServices } from "../../../lib/fixtures.ts";
import { formatDayTimeRange } from "../../../lib/datetime.ts";
import { t } from "../../../locales/i18n.ts";

const now = Temporal.Instant.from("2026-06-10T12:00:00Z").epochMilliseconds;
const schedules = buildRecordingSchedules(now);
const scheduled = schedules[0];

function setup(override: Partial<Parameters<typeof RecordingScheduleRow>[0]> = {}) {
  const props = {
    schedule: scheduled,
    service: sampleServices[0],
    currentEpochMs: now,
    onSelect: vi.fn(),
    onCancel: vi.fn(),
    ...override,
  };
  render(
    <ul>
      <RecordingScheduleRow {...props} />
    </ul>,
  );
  return props;
}

describe("ScheduleRow", () => {
  it("番組名・局名・時刻を出す", () => {
    setup();
    expect(screen.getByText(scheduled.program.name!)).toBeTruthy();
    expect(screen.getByText(sampleServices[0].name)).toBeTruthy();
    expect(
      screen.getByText(
        formatDayTimeRange(
          scheduled.program.startAt,
          scheduled.program.startAt + scheduled.program.duration,
          now,
          t("recordings.today"),
        ),
      ),
    ).toBeTruthy();
  });

  it("番組名が無ければ「番組名なし」を出す", () => {
    setup({ schedule: { ...scheduled, program: { ...scheduled.program, name: "" } } });
    expect(screen.getByText(t("recordings.noName"))).toBeTruthy();
  });

  it("局が無ければ局名を出さない", () => {
    setup({ service: undefined });
    expect(screen.queryByText(sampleServices[0].name)).toBeNull();
  });

  it("行を押すと onSelect、「取り消す」を押すと onCancel だけが呼ばれる", () => {
    const props = setup();
    fireEvent.click(screen.getByText(scheduled.program.name!));
    expect(props.onSelect).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: t("recordings.cancel") }));
    expect(props.onCancel).toHaveBeenCalledTimes(1);
    expect(props.onSelect).toHaveBeenCalledTimes(1);
  });

  it("onCancel が無ければ「取り消す」を出さない", () => {
    setup({ onCancel: undefined });
    expect(screen.queryByRole("button", { name: t("recordings.cancel") })).toBeNull();
  });

  it.each(["scheduled", "tracking"] as const)("%s にはバッジを出さない", (state) => {
    setup({ schedule: { ...scheduled, state } });
    expect(screen.queryByText(t(`program.recordingStatus.${state}`))).toBeNull();
  });

  it.each(["recording", "rescheduling", "finished", "failed"] as const)(
    "%s にはバッジを出す",
    (state) => {
      setup({ schedule: { ...scheduled, state } });
      expect(screen.getByText(t(`program.recordingStatus.${state}`))).toBeTruthy();
    },
  );

  it("失敗で理由があれば、理由を 1 行で出す", () => {
    setup({
      schedule: {
        ...scheduled,
        state: "failed",
        failedReason: { type: "io-error", message: "disk full" },
      },
    });
    expect(screen.getByText(t("recordings.failedReason.io-error"))).toBeTruthy();
  });

  it.each([
    ["理由が無い", undefined],
    ["未知の種類", { type: "unknown" }],
  ])("失敗でも%sなら理由を出さない", (_, failedReason) => {
    setup({
      schedule: { ...scheduled, state: "failed", failedReason } as unknown as typeof scheduled,
    });
    for (const type of [
      "start-recording-failed",
      "io-error",
      "pipeline-error",
      "need-rescheduling",
      "program-ended",
      "schedule-expired",
      "removed-from-epg",
    ]) {
      expect(screen.queryByText(t(`recordings.failedReason.${type}`))).toBeNull();
    }
    expect(screen.queryByText(/recordings\.failedReason/)).toBeNull();
  });

  it("失敗以外では、理由があっても出さない", () => {
    setup({
      schedule: {
        ...scheduled,
        state: "finished",
        failedReason: { type: "removed-from-epg" },
      },
    });
    expect(screen.queryByText(t("recordings.failedReason.removed-from-epg"))).toBeNull();
  });
});
