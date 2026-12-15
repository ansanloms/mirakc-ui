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
  it("長さの境で 3 段階に出し分ける", () => {
    const cases = [
      [5, "tiny"],
      [6, "short"],
      [15, "short"],
      [16, "normal"],
    ] as const;
    for (const [minutes, tier] of cases) {
      const { unmount } = setup({ program: withMinutes(minutes) });
      expect(screen.getByRole("button").getAttribute("data-tier")).toBe(tier);
      unmount();
    }
  });

  it("表に出る長さが渡されたらそれで段階を決める", () => {
    setup({ visibleMinutes: 3 });
    expect(screen.getByRole("button").getAttribute("data-tier")).toBe("tiny");
  });

  it("通常は開始時刻・番組名・記号を出す", () => {
    setup({ program: { ...program, name: "ニュース７[字]" } });
    expect(screen.getByText(formatHm(program.startAt))).toBeTruthy();
    expect(screen.getByText("ニュース７")).toBeTruthy();
    expect(screen.getByText("字")).toBeTruthy();
  });

  it("短いと番組名と開始時刻だけを出し、記号は出さない", () => {
    setup({ program: { ...withMinutes(10), name: "ニュース７[字]" } });
    expect(screen.getByText("ニュース７")).toBeTruthy();
    expect(screen.queryByText("字")).toBeNull();
  });

  it("ごく短いと中身を出さず、aria-label と title に時刻と番組名を持つ", () => {
    setup({ program: withMinutes(4) });
    const button = screen.getByRole("button");
    expect(button.textContent).toBe("");
    const label = `${formatHm(program.startAt)} ニュース７`;
    expect(button.getAttribute("aria-label")).toBe(label);
    expect(button.getAttribute("title")).toBe(label);
  });

  it("予約はバッジと状態を aria-label に出す", () => {
    for (const state of ["scheduled", "tracking", "rescheduling"] as const) {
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

  it("録画済み・失敗・状態なしは印を出さない", () => {
    for (const state of ["finished", "failed", undefined] as const) {
      const { unmount } = setup({ state });
      const button = screen.getByRole("button");
      expect(button.getAttribute("data-mark")).toBeNull();
      expect(button.getAttribute("aria-label")).toBe(`${formatHm(program.startAt)} ニュース７`);
      unmount();
    }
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

  it("通常の段では、時刻と番組名を同じ貼り付く枠に入れる", () => {
    setup();
    const time = screen.getByText(formatHm(program.startAt));
    const title = screen.getByText("ニュース７", { selector: "span" });
    expect(time.parentElement?.parentElement).toBe(title.parentElement);
  });
});
