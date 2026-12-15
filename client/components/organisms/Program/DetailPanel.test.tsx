import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import ProgramDetailPanel from "./DetailPanel.tsx";
import { renderWithRouter } from "../../../lib/test-router.tsx";
import { formatMonthDayWeekday, zonedFromEpochMs } from "../../../lib/datetime.ts";
import { buildSamplePrograms, sampleServices } from "../../../lib/fixtures.ts";
import type { components } from "../../../lib/api/schema.d.ts";
import { t } from "../../../locales/i18n.ts";

type Schedule = components["schemas"]["WebRecordingSchedule"];

const base = 1736900000000;
const programs = buildSamplePrograms(base);
const program = programs[0];
const service = sampleServices[0];

// 各放送状態を踏むための now (program.startAt 基準)。
const beforeStart = program.startAt - 60 * 60 * 1000; // upcoming
const duringAir = program.startAt + 60 * 1000; // airing
const afterEnd = program.startAt + program.duration + 60 * 1000; // ended

function setup(
  override: Partial<ComponentProps<typeof ProgramDetailPanel>> & { now?: number } = {},
) {
  // テストは放送状態を epoch ms の now で指定する。component が要求する
  // currentDate (ZonedDateTime) へここで変換する。
  const { now = beforeStart, ...rest } = override;
  const props = {
    program,
    service,
    addRecordingSchedule: vi.fn(),
    removeRecordingSchedule: vi.fn(),
    loading: false,
    open: true,
    modal: false,
    onClose: vi.fn(),
    currentDate: zonedFromEpochMs(now),
    ...rest,
  };
  return { ...renderWithRouter(<ProgramDetailPanel {...props} />), props };
}

describe("ProgramDetailPanel", () => {
  it("題・チャンネル名・説明を描画する", async () => {
    setup();
    expect(await screen.findByText(program.name!)).toBeTruthy();
    expect(screen.getByText(service.name!)).toBeTruthy();
    expect(screen.getByText(program.description!)).toBeTruthy();
  });

  it("未開始 (upcoming) かつ予約なしで録画予約ボタンを出し、押すと addRecordingSchedule が発火する", async () => {
    const { props } = setup({ now: beforeStart, recordingSchedule: undefined });
    const reserveBtn = await screen.findByText(t("program.detail.reserve"));
    fireEvent.click(reserveBtn);
    expect(props.addRecordingSchedule).toHaveBeenCalledTimes(1);
  });

  it("未開始かつ予約済 (scheduled) で解除ボタンを出し、押すと removeRecordingSchedule が発火する", async () => {
    const schedule: Schedule = {
      program,
      state: "scheduled",
      options: { contentPath: "x.m2ts" },
      tags: [],
    };
    const { props } = setup({ now: beforeStart, recordingSchedule: schedule });
    const cancelBtn = await screen.findByText(t("program.detail.cancelReserve"));
    fireEvent.click(cancelBtn);
    expect(props.removeRecordingSchedule).toHaveBeenCalledTimes(1);
    // 予約ボタンは出ない。
    expect(screen.queryByText(t("program.detail.reserve"))).toBeNull();
    // 頭に録画予約バッジを出す。
    expect(screen.getByText(t("program.recordingStatus.scheduled"))).toBeTruthy();
  });

  it("放送中 (airing) で視聴 Link を出す", async () => {
    setup({ now: duringAir });
    const watchLink = await screen.findByText(t("program.detail.watch"));
    // Link は <a> として描画される。
    expect(watchLink.closest("a")).not.toBeNull();
    // 放送中は録画予約系ボタンを出さない。
    expect(screen.queryByText(t("program.detail.reserve"))).toBeNull();
  });

  it("終了 (ended) かつ録画済でなければ操作のボタンは無い", async () => {
    setup({ now: afterEnd, recordingSchedule: undefined });
    await screen.findByText(program.name!);
    expect(screen.queryByText(t("program.detail.reserve"))).toBeNull();
    expect(screen.queryByText(t("program.detail.cancelReserve"))).toBeNull();
    expect(screen.queryByText(t("program.detail.watch"))).toBeNull();
    // 閉じるは頭のボタンだけ。操作のボタンは 1 つも無い。
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual([
      t("common.close"),
    ]);
  });

  it("録画済 (state=finished) で頭に録画済バッジを出し、操作は無い", async () => {
    const schedule: Schedule = {
      program,
      state: "finished",
      options: { contentPath: "x.m2ts" },
      tags: [],
    };
    setup({ now: afterEnd, recordingSchedule: schedule });
    await screen.findByText(program.name!);
    // 頭に録画済バッジを出す。
    expect(screen.getByText(t("program.recordingStatus.finished"))).toBeTruthy();
    // records 再生 API は無いので録画系の操作は出さない。
    expect(screen.queryByText(t("program.detail.watch"))).toBeNull();
    expect(screen.queryByText(t("program.detail.reserve"))).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("録画中 (state=recording) で頭に録画中バッジを出す", async () => {
    const schedule: Schedule = {
      program,
      state: "recording",
      options: { contentPath: "x.m2ts" },
      tags: [],
    };
    setup({ now: duringAir, recordingSchedule: schedule });
    await screen.findByText(program.name!);
    expect(screen.getByText(t("program.recordingStatus.recording"))).toBeTruthy();
  });

  it("閉じるボタンで onClose が発火する", async () => {
    const { props } = setup();
    const closeBtn = await screen.findByRole("button", { name: t("common.close") });
    fireEvent.click(closeBtn);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("loading 中は予約ボタンを押しても addRecordingSchedule が発火しない", async () => {
    const { props } = setup({
      now: beforeStart,
      recordingSchedule: undefined,
      loading: true,
    });
    const reserveBtn = await screen.findByText(t("program.detail.reserve"));
    fireEvent.click(reserveBtn);
    expect(props.addRecordingSchedule).not.toHaveBeenCalled();
  });

  it("loading 中は録画予約ボタンにスピナー (loader-circle) を出す", async () => {
    setup({ now: beforeStart, recordingSchedule: undefined, loading: true });
    await screen.findByText(t("program.detail.reserve"));
    expect(document.querySelector('[data-icon="loader-circle"]')).toBeTruthy();
  });

  it("非 loading では録画予約ボタンにスピナーを出さない", async () => {
    setup({ now: beforeStart, recordingSchedule: undefined, loading: false });
    await screen.findByText(t("program.detail.reserve"));
    expect(document.querySelector('[data-icon="loader-circle"]')).toBeNull();
  });

  it("放送中に「放送中」のバッジを出す", async () => {
    setup({ now: duringAir });
    expect(await screen.findByText(t("program.detail.airing"))).toBeTruthy();
  });

  it("放送前と終了後は「放送中」のバッジを出さない", async () => {
    const { unmount } = setup({ now: beforeStart });
    await screen.findByText(program.name!);
    expect(screen.queryByText(t("program.detail.airing"))).toBeNull();
    unmount();
    setup({ now: afterEnd });
    await screen.findByText(program.name!);
    expect(screen.queryByText(t("program.detail.airing"))).toBeNull();
  });

  it("日時に「月日(曜日)」と所要時間を出す", async () => {
    const { container } = setup();
    await screen.findByText(program.name!);
    expect(container.textContent).toContain(formatMonthDayWeekday(program.startAt));
    expect(container.textContent).toContain(
      t("program.duration", { min: Math.round(program.duration / 60000) }),
    );
  });

  it("modal=false では aside、modal=true では dialog で描く", async () => {
    const view = setup({ modal: false });
    await screen.findByText(program.name!);
    expect(view.container.querySelector("aside")).not.toBeNull();
    expect(view.container.querySelector("dialog")).toBeNull();
    view.unmount();
    const sheet = setup({ modal: true });
    await screen.findByText(program.name!);
    expect(sheet.container.querySelector("dialog")).not.toBeNull();
    expect(sheet.container.querySelector("aside")).toBeNull();
  });

  it("記号は番組名の見出しの外に出す", async () => {
    setup({ program: { ...program, name: "[字][デ]" + program.name } });
    const heading = await screen.findByRole("heading", { level: 2 });
    const mark = screen.getByText("字幕放送");
    expect(heading.contains(mark)).toBe(false);
    expect(heading.textContent).not.toContain("字幕放送");
  });
});
