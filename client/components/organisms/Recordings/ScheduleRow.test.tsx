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
});
