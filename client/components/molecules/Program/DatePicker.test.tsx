import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ProgramDatePicker from "./DatePicker.tsx";
import { formatMdZoned, formatWeekdayZoned } from "../../../lib/datetime.ts";
import { t } from "../../../locales/i18n.ts";

// 固定の「今日」をシステム TZ の ZonedDateTime で決め打ちする（2026-03-09 は月曜）。
const today = Temporal.ZonedDateTime.from(`2026-03-09T00:00:00[${Temporal.Now.timeZoneId()}]`);

function setup(override: Partial<ComponentProps<typeof ProgramDatePicker>> = {}) {
  const props = {
    targetDate: today,
    onChangeDate: vi.fn(),
    currentEpochMs: today.epochMilliseconds,
    ...override,
  };
  return { ...render(<ProgramDatePicker {...props} />), props };
}

const label = (date: Temporal.ZonedDateTime) =>
  `${formatMdZoned(date)}(${formatWeekdayZoned(date)})`;

describe("ProgramDatePicker", () => {
  it("現在 (targetDate) の日付を表示する", () => {
    setup();
    expect(screen.getByRole("button", { name: label(today) })).toBeTruthy();
  });

  it("targetDate が今日なら前の日ボタンが disabled", () => {
    setup();
    const prev = screen.getByLabelText(t("program.toolbar.prevDay"));
    expect((prev as HTMLButtonElement).disabled).toBe(true);
  });

  it("targetDate が今日でなければ前の日ボタンは押せて onChangeDate が発火する", () => {
    const tomorrow = today.add({ days: 1 });
    const { props } = setup({ targetDate: tomorrow });
    const prev = screen.getByLabelText(t("program.toolbar.prevDay"));
    expect((prev as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(prev);
    expect(props.onChangeDate).toHaveBeenCalledTimes(1);
  });

  it("日付ボタンを押すとメニューが開き「今日」ラベルが現れる", () => {
    setup();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.queryByText(t("program.toolbar.today"))).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: label(today) }));
    expect(screen.getByRole("menu", { name: t("program.toolbar.pickDate") })).toBeTruthy();
    expect(screen.getAllByRole("menuitemradio")).toHaveLength(8);
    expect(screen.getByText(t("program.toolbar.today"))).toBeTruthy();
  });

  it("メニューで別日を選ぶと onChangeDate が発火して閉じる", () => {
    const onChangeDate = vi.fn();
    setup({ onChangeDate });
    fireEvent.click(screen.getByRole("button", { name: label(today) }));
    const tomorrow = today.add({ days: 1 });
    fireEvent.click(screen.getByRole("menuitemradio", { name: label(tomorrow) }));
    expect(onChangeDate).toHaveBeenCalledTimes(1);
    expect(onChangeDate.mock.calls[0][0].toString()).toBe(tomorrow.toString());
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("選択中の日に aria-checked が付く", () => {
    const tomorrow = today.add({ days: 1 });
    setup({ targetDate: tomorrow });
    fireEvent.click(screen.getByRole("button", { name: label(tomorrow) }));
    expect(
      screen.getByRole("menuitemradio", { name: label(tomorrow) }).getAttribute("aria-checked"),
    ).toBe("true");
  });

  it("Esc で閉じる", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: label(today) }));
    fireEvent.keyDown(screen.getAllByRole("menuitemradio")[0], { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("外側を押すと閉じ、日付ボタンをもう一度押しても閉じる", () => {
    setup();
    const trigger = screen.getByRole("button", { name: label(today) });
    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeTruthy();
    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("aria-expanded が開閉で変わる", () => {
    setup();
    const trigger = screen.getByRole("button", { name: label(today) });
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(screen.getAllByRole("menuitemradio")[0], { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });
});
