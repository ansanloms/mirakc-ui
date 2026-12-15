import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ProgramCell from "./Cell.tsx";
import { buildSamplePrograms } from "../../../lib/fixtures.ts";
import { formatHm } from "../../../lib/datetime.ts";
import { t } from "../../../locales/i18n.ts";

const MINUTE_MS = 60 * 1000;
const base = 1736900000000;
const program = { ...buildSamplePrograms(base)[0], name: "ニュース７" };

function setup(props: Partial<Parameters<typeof ProgramCell>[0]> = {}) {
  return render(
    <ProgramCell
      program={program}
      now={program.startAt - MINUTE_MS}
      onSelect={() => {}}
      {...props}
    />,
  );
}

function withMinutes(minutes: number) {
  return { ...program, duration: minutes * MINUTE_MS };
}

describe("ProgramCell", () => {
  it("通常は開始時刻・番組名・記号を出す", () => {
    setup({ program: { ...program, name: "ニュース７[字]" } });
    expect(screen.getByText(formatHm(program.startAt))).toBeTruthy();
    expect(screen.getByText("ニュース７")).toBeTruthy();
    expect(screen.getByText("字")).toBeTruthy();
  });

  it("5 分の番組でも、開始時刻・番組名・記号を出す", () => {
    setup({ program: { ...withMinutes(5), name: "ニュース７[字]" } });
    const button = screen.getByRole("button");
    expect(button.textContent).toContain(formatHm(program.startAt));
    expect(screen.getByText("ニュース７")).toBeTruthy();
    expect(screen.getByText("字")).toBeTruthy();
  });

  it("予約はバッジと状態を aria-label に出す", () => {
    for (const state of ["scheduled", "tracking"] as const) {
      const { unmount } = setup({ state });
      const button = screen.getByRole("button");
      expect(screen.getByText(t("program.cell.reserved"))).toBeTruthy();
      expect(button.getAttribute("data-mark")).toBe("reserved");
      expect(button.getAttribute("aria-label")).toContain(t("program.cell.reservedLabel"));
      unmount();
    }
  });

  it("録画中はバッジと状態を aria-label に出す", () => {
    setup({ state: "recording" });
    const button = screen.getByRole("button");
    expect(screen.getByText(t("program.recordingStatus.recording"))).toBeTruthy();
    expect(button.getAttribute("data-mark")).toBe("recording");
    expect(button.getAttribute("aria-label")).toContain(t("program.recordingStatus.recording"));
  });

  it("再予約中は予約の枠のまま、再予約中のバッジと状態を出す", () => {
    setup({ state: "rescheduling" });
    const button = screen.getByRole("button");
    expect(button.getAttribute("data-mark")).toBe("reserved");
    expect(screen.queryByText(t("program.cell.reserved"))).toBeNull();
    expect(screen.getByText(t("program.recordingStatus.rescheduling"))).toBeTruthy();
    expect(button.getAttribute("aria-label")).toContain(t("program.recordingStatus.rescheduling"));
    expect(button.getAttribute("title")).toContain(t("program.recordingStatus.rescheduling"));
  });

  it("録画済み・失敗は枠を付けず、バッジと状態を出す", () => {
    for (const state of ["finished", "failed"] as const) {
      const { unmount } = setup({ state });
      const button = screen.getByRole("button");
      const text = t(`program.recordingStatus.${state}`);
      expect(button.getAttribute("data-mark")).toBeNull();
      expect(screen.getByText(text)).toBeTruthy();
      expect(button.getAttribute("aria-label")).toBe(
        `${formatHm(program.startAt)} ニュース７ ${text}`,
      );
      expect(button.getAttribute("title")).toBe(button.getAttribute("aria-label"));
      unmount();
    }
  });

  it("状態なしは印を出さない", () => {
    setup();
    const button = screen.getByRole("button");
    expect(button.getAttribute("data-mark")).toBeNull();
    expect(button.getAttribute("aria-label")).toBe(`${formatHm(program.startAt)} ニュース７`);
  });

  it("終わった番組 (終了 <= 現在) に印を付ける", () => {
    const end = program.startAt + program.duration;
    const { unmount } = setup({ now: end });
    expect(screen.getByRole("button").getAttribute("data-past")).toBe("true");
    unmount();
    setup({ now: end - 1 });
    expect(screen.getByRole("button").getAttribute("data-past")).toBe("false");
  });

  it("押すと onSelect が呼ばれる", () => {
    const onSelect = vi.fn();
    setup({ onSelect });
    fireEvent.click(screen.getByRole("button"));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("時刻と番組名を同じ貼り付く枠に入れる", () => {
    setup();
    const time = screen.getByText(formatHm(program.startAt));
    const title = screen.getByText("ニュース７", { selector: "span" });
    expect(time.parentElement?.parentElement).toBe(title.parentElement);
  });
});
