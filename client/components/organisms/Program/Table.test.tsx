import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import ProgramTable from "./Table.tsx";
import { renderWithRouter } from "../../../lib/test-router.tsx";
import { formatHm, zonedFromEpochMs } from "../../../lib/datetime.ts";
import { buildSamplePrograms, sampleSchedules, sampleServices } from "../../../lib/fixtures.ts";
import { serviceLogoUrl } from "../../../lib/service.ts";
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
  it("番組名と局の見出し（Link）を描画する", async () => {
    setup();
    expect(await screen.findByText("ニュース７")).toBeTruthy();
    expect(screen.getByText("NHK総合")).toBeTruthy();
  });

  it("局の見出しは視聴へのリンクで、aria-label に局名を持つ", async () => {
    setup();
    await screen.findByText("ニュース７");
    const link = screen.getByRole("link", {
      name: t("program.watchService", { name: sampleServices[0].name }),
    });
    expect(link.getAttribute("href")).toContain(`/watch/${sampleServices[0].id}`);
  });

  it("ロゴを持つサービスの見出しにだけ img を出す", async () => {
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
    expect(container.querySelector('[data-now="line"]')).not.toBeNull();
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
    // 範囲の頭から 2 時間ぶん (120 分)。切らなければ 3 時間 (180 分)。
    expect(slot.style.top).toBe("calc(var(--minute) * 0)");
    expect(slot.style.height).toBe("calc(calc(var(--minute) * 120) - 2px)");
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
