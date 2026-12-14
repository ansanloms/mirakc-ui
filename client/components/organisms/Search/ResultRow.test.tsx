import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ResultRow from "./ResultRow.tsx";
import { buildRecordingSchedules, sampleServices } from "../../../lib/fixtures.ts";
import { formatHm } from "../../../lib/datetime.ts";
import { t } from "../../../locales/i18n.ts";

const now = Temporal.Instant.from("2026-06-10T12:00:00Z").epochMilliseconds;
const schedule = buildRecordingSchedules(now)[0];
const { program } = schedule;

function setup(override: Partial<Parameters<typeof ResultRow>[0]> = {}) {
  const props = {
    program,
    service: sampleServices[0],
    onSelect: vi.fn(),
    ...override,
  };
  render(
    <ul>
      <ResultRow {...props} />
    </ul>,
  );
  return props;
}

describe("ResultRow", () => {
  it("番組名・局名・時刻 (日付なし) を出す", () => {
    setup();
    expect(screen.getByText(program.name!)).toBeTruthy();
    expect(screen.getByText(sampleServices[0].name)).toBeTruthy();
    expect(
      screen.getByText(
        `${formatHm(program.startAt)} – ${formatHm(program.startAt + program.duration)}`,
      ),
    ).toBeTruthy();
  });

  it("局が無ければ局名を出さない", () => {
    setup({ service: undefined });
    expect(screen.queryByText(sampleServices[0].name)).toBeNull();
  });

  it("行を押すと onSelect が呼ばれる", () => {
    const props = setup();
    fireEvent.click(screen.getByText(program.name!));
    expect(props.onSelect).toHaveBeenCalledTimes(1);
  });

  it("予約が無ければバッジを出さない", () => {
    setup();
    expect(screen.queryByText(t("program.recordingStatus.scheduled"))).toBeNull();
  });

  it.each(["scheduled", "tracking", "recording", "finished"] as const)(
    "予約が %s ならバッジを出す",
    (state) => {
      setup({ schedule: { ...schedule, state } });
      expect(screen.getByText(t(`program.recordingStatus.${state}`))).toBeTruthy();
    },
  );
});
