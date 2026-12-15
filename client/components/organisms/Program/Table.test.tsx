import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import ProgramTable from "./Table.tsx";
import { renderWithRouter } from "../../../lib/test-router.tsx";
import { formatH, formatHm, zonedFromEpochMs } from "../../../lib/datetime.ts";
import { buildSamplePrograms, sampleSchedules, sampleServices } from "../../../lib/fixtures.ts";
import { serviceLogoUrl, serviceNumber } from "../../../lib/service.ts";
import { t } from "../../../locales/i18n.ts";
import type { components } from "../../../lib/api/schema.d.ts";

type Schedule = components["schemas"]["WebRecordingSchedule"];
type Program = components["schemas"]["MirakurunProgram"];

const HOUR = 60 * 60 * 1000;

// 固定の基準時刻で番組を組み、表示窓と現在時刻を決め打ちする（now を注入）。
const base = 1736900000000;
const programs = buildSamplePrograms(base);
const fromMs = base - HOUR;
const toMs = base + 5 * HOUR;
const now = base + 10 * 60 * 1000;

function setup(props: Partial<Parameters<typeof ProgramTable>[0]> = {}) {
  return renderWithRouter(
    <ProgramTable
      services={sampleServices}
      programs={programs}
      recordingSchedules={sampleSchedules}
      displayFromMs={fromMs}
      displayToMs={toMs}
      currentDate={zonedFromEpochMs(now)}
      setProgram={() => {}}
      {...props}
    />,
  );
}

describe("ProgramTable", () => {
  it("番組が 0 件なら空の表示を出し、局の見出しと時刻の目盛りを出さない", async () => {
    setup({ programs: [] });
    expect(await screen.findByText(t("program.noPrograms.title"))).toBeTruthy();
    expect(screen.queryByText("NHK総合")).toBeNull();
    expect(screen.queryByText(formatH(fromMs))).toBeNull();
  });

  it("全番組が表示範囲の外なら、番組が 0 件のときと同じ空の表示を出す", async () => {
    setup({ displayFromMs: toMs + HOUR, displayToMs: toMs + 7 * HOUR });
    expect(await screen.findByText(t("program.noPrograms.title"))).toBeTruthy();
    expect(screen.queryByText("NHK総合")).toBeNull();
  });

  it("番組名と局の見出し（Link）を描画する", async () => {
    setup();
    expect(await screen.findByText("ニュース７")).toBeTruthy();
    expect(screen.getByText("NHK総合")).toBeTruthy();
  });

  it("番組のセルを包む要素に data-program-id を持つ", async () => {
    const { container } = setup();
    await screen.findByText("ニュース７");
    const slot = container.querySelector(`[data-program-id="${programs[0].id}"]`);
    expect(slot?.textContent).toContain(programs[0].name?.slice(0, 3) ?? "");
  });

  it("局の見出しは視聴へのリンクで、aria-label に局名を持つ", async () => {
    setup();
    await screen.findByText("ニュース７");
    const link = screen.getByRole("link", {
      name: t("program.watchService", { name: sampleServices[0].name }),
    });
    expect(link.getAttribute("href")).toContain(`/watch/${sampleServices[0].id}`);
  });

  it("ロゴを持つ局の見出しは img を出し、どちらも局番号の文字を持つ", async () => {
    const services = [
      { ...sampleServices[0], hasLogoData: true },
      { ...sampleServices[1], hasLogoData: false },
    ];
    const { container } = setup({ services });
    await screen.findByText("ニュース７");
    const imgs = container.querySelectorAll("img");
    expect(imgs.length).toBe(1);
    expect(imgs[0].getAttribute("src")).toBe(serviceLogoUrl(services[0]));
    expect(imgs[0].closest("a")?.textContent).toContain(services[0].name);
    const numbers = container.querySelectorAll("a[href] > span:first-child");
    expect(numbers[0].querySelector("img")).not.toBeNull();
    expect(numbers[0].textContent).toBe(String(serviceNumber(services[0])));
    expect(numbers[1].textContent).toBe(String(serviceNumber(services[1])));
  });

  it("番組のセルを押すと setProgram が呼ばれる", async () => {
    const setProgram = vi.fn();
    setup({ setProgram });
    const cell = (await screen.findByText("ニュース７")).closest("button");
    expect(cell).not.toBeNull();
    fireEvent.click(cell!);
    expect(setProgram).toHaveBeenCalledTimes(1);
    expect(setProgram.mock.calls[0][0].name).toBe("ニュース７");
  });

  it("録画中の予約をセルの印に反映する", async () => {
    const schedule: Schedule = {
      program: programs[0],
      state: "recording",
      options: { contentPath: "x.m2ts" },
      tags: [],
    };
    setup({ recordingSchedules: [schedule] });
    const cell = (await screen.findByText("ニュース７")).closest("button");
    expect(cell?.getAttribute("data-mark")).toBe("recording");
  });

  it("現在が範囲にあれば、線と時刻のチップを出す", async () => {
    const { container } = setup();
    await screen.findByText("ニュース７");
    // 現在は範囲の頭から 70 分 (= 71 行目)。
    expect((container.querySelector('[data-now="line"]') as HTMLElement).style.gridRow).toBe("71");
    expect(container.querySelector('[data-now="chip"]')?.textContent).toBe(formatHm(now));
  });

  it("現在が範囲に無ければ、線もチップも出さない", async () => {
    const { container } = setup({ currentDate: zonedFromEpochMs(toMs + HOUR) });
    await screen.findByText("ニュース７");
    expect(container.querySelector('[data-now="line"]')).toBeNull();
    expect(container.querySelector('[data-now="chip"]')).toBeNull();
  });

  it("範囲をはみ出す番組は範囲の端で切る", async () => {
    const service = sampleServices[0];
    const long: Program = {
      ...programs[0],
      id: 999,
      name: "長い番組",
      serviceId: service.serviceId,
      startAt: fromMs - HOUR,
      duration: 3 * HOUR,
    };
    setup({ programs: [long], services: [service] });
    const slot = (await screen.findByText("長い番組")).closest("button")!.parentElement!;
    // 範囲の頭 (1 行目) から 2 時間ぶん (120 行)。切らなければ 3 時間 (180 行)。
    expect(slot.style.gridRow).toBe("1 / 121");
  });

  it("丸めると範囲の外になる番組は描かない", async () => {
    const service = sampleServices[0];
    const mk = (id: number, name: string, startAt: number, duration: number): Program => ({
      ...programs[0],
      id,
      name,
      serviceId: service.serviceId,
      startAt,
      duration,
    });
    const edge = [
      mk(990, "終わりの直前", toMs - 20 * 1000, 10 * 60 * 1000),
      mk(991, "始まりの直後に終わる", fromMs - 10 * 60 * 1000, 10 * 60 * 1000 + 20 * 1000),
      mk(992, "範囲内", fromMs + 60 * 1000, 10 * 60 * 1000),
    ];
    setup({ programs: edge, services: [service], recordingSchedules: [] });
    const slot = (await screen.findByText("範囲内")).closest("button")!.parentElement!;
    expect(slot.style.gridRow).toBe("2 / 12");
    expect(screen.queryByText("終わりの直前")).toBeNull();
    expect(screen.queryByText("始まりの直後に終わる")).toBeNull();
  });

  it("番組は開始と終了の分の行にまたがる", async () => {
    const service = sampleServices[0];
    const program: Program = {
      ...programs[0],
      id: 995,
      name: "途中から",
      serviceId: service.serviceId,
      startAt: fromMs + 90 * 60 * 1000,
      duration: 30 * 60 * 1000,
    };
    setup({ programs: [program], services: [service] });
    const slot = (await screen.findByText("途中から")).closest("button")!.parentElement!;
    expect(slot.style.gridRow).toBe("91 / 121");
    expect(slot.style.gridColumn).toBe("2");
  });

  it("1 分・5 分・10 分・15 分の番組も、開始時刻と番組名を描く", async () => {
    const service = sampleServices[0];
    const shorts: Program[] = [1, 5, 10, 15].map((minutes, index) => ({
      ...programs[0],
      id: 900 + index,
      name: `短い${minutes}分`,
      serviceId: service.serviceId,
      startAt: fromMs + (20 * index + 1) * 60 * 1000,
      duration: minutes * 60 * 1000,
    }));
    setup({ programs: shorts, services: [service], recordingSchedules: [] });
    for (const program of shorts) {
      const button = (await screen.findByText(program.name!)).closest("button")!;
      expect(button.textContent).toContain(formatHm(program.startAt));
    }
  });

  it("範囲の外の番組は出さない", async () => {
    const service = sampleServices[0];
    const outside: Program = {
      ...programs[0],
      id: 998,
      name: "範囲外",
      serviceId: service.serviceId,
      startAt: toMs,
    };
    setup({ programs: [...programs, outside] });
    await screen.findByText("ニュース７");
    expect(screen.queryByText("範囲外")).toBeNull();
  });

  it("名前の無い番組は出さない", async () => {
    const service = sampleServices[0];
    const unnamed: Program[] = [
      { ...programs[0], id: 996, name: "", serviceId: service.serviceId, startAt: base },
      { ...programs[0], id: 997, name: undefined, serviceId: service.serviceId, startAt: base },
    ];
    const { container } = setup({ programs: [...programs, ...unnamed] });
    await screen.findByText("ニュース７");
    expect(container.querySelectorAll("button").length).toBe(programs.filter((p) => p.name).length);
  });

  it("時間の数を --hours として外枠に渡す", async () => {
    const { container } = setup();
    await screen.findByText("ニュース７");
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue("--hours")).toBe(
      "6",
    );
  });
});
