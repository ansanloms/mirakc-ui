import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import Program from "./Program.tsx";
import { renderWithRouter } from "../../lib/test-router.tsx";
import { nowZoned } from "../../lib/datetime.ts";
import { t } from "../../locales/i18n.ts";
import { buildSamplePrograms, sampleSchedules, sampleServices } from "../../lib/fixtures.ts";

// 「現在」起点で番組を組み、targetDate も現在にすることで番組表の表示窓
// (startOfHour(now)..+24h) に放送中・直後の番組が入る。時刻の厳密一致は避け、
// 構造 (ツールバー / リンク / 空状態) で検証する。
const today = nowZoned();
const now = today.epochMilliseconds;
const programs = buildSamplePrograms(now);

function setup(overrides: Partial<Parameters<typeof Program>[0]> = {}) {
  return renderWithRouter(
    <Program
      status="ready"
      onRetry={() => {}}
      onNow={() => {}}
      services={sampleServices}
      programs={programs}
      recordingSchedules={sampleSchedules}
      targetDate={today}
      currentEpochMs={now}
      setTargetDate={() => {}}
      channelType="GR"
      onChangeChannelType={() => {}}
      onSelectProgram={() => {}}
      {...overrides}
    />,
  );
}

describe("Program template", () => {
  it("日付ピッカーの「今日」は実時刻ではなく渡した currentEpochMs から決まる", async () => {
    // 実行日から離れた過去の固定日。実時刻基準なら「今日より前」になり、判定が変わる。
    const fixed = Temporal.ZonedDateTime.from(`2026-03-09T00:00:00[${Temporal.Now.timeZoneId()}]`);
    const { unmount } = setup({
      targetDate: fixed,
      currentEpochMs: fixed.epochMilliseconds,
    });
    const prev = await screen.findByLabelText(t("program.toolbar.prevDay"));
    expect((prev as HTMLButtonElement).disabled).toBe(true);
    unmount();

    setup({
      targetDate: fixed.add({ days: 1 }),
      currentEpochMs: fixed.epochMilliseconds,
    });
    const prevNext = await screen.findByLabelText(t("program.toolbar.prevDay"));
    expect((prevNext as HTMLButtonElement).disabled).toBe(false);
  });

  it("ツールバーに検索のボタンを出さない (検索はヘッダの入口から開く)", async () => {
    setup();
    expect(await screen.findByText(t("program.channelType.GR"))).toBeTruthy();
    expect(screen.queryByText(t("search.label"))).toBeNull();
  });

  it("channelType=GR では地上波の番組表 (サービスヘッダ Link) を描画する", async () => {
    setup();
    // 地上波 (GR) の放送局が表示窓内に出る。
    expect(await screen.findByText("NHK総合")).toBeTruthy();
    expect(screen.getAllByRole("link").length).toBeGreaterThan(0);
  });

  it("channelType=BS では BS の放送局を描画する", async () => {
    setup({ channelType: "BS" });
    expect(await screen.findByText("BS NHK")).toBeTruthy();
    // 地上波の放送局は出ない。
    expect(screen.queryByText("NHK総合")).toBeNull();
  });

  it("該当 channel type に放送局が無ければ空状態を出す", async () => {
    setup({ services: [] });
    expect(
      await screen.findByText(t("program.empty.title", { channelType: "地上波" })),
    ).toBeTruthy();
  });

  it("局はあるが番組が 0 件なら、ツールバーと空の表示を出す", async () => {
    setup({ programs: [] });
    expect(await screen.findByText(t("program.noPrograms.title"))).toBeTruthy();
    expect(screen.getByText(t("program.channelType.GR"))).toBeTruthy();
  });

  it("空の文言は放送波で変わる", async () => {
    setup({ services: [], channelType: "BS" });
    expect(await screen.findByText(t("program.empty.title", { channelType: "BS" }))).toBeTruthy();
  });

  it("どの状態でもツールバーを出す", async () => {
    for (const status of ["loading", "error", "ready"] as const) {
      const { unmount } = setup({ status });
      expect(await screen.findByText(t("program.channelType.BS"))).toBeTruthy();
      expect(screen.getByRole("button", { name: t("program.now") })).toBeTruthy();
      unmount();
    }
  });

  it("loading は role=status の骨組みを出し、表は出さない", async () => {
    setup({ status: "loading" });
    expect(await screen.findByRole("status", { name: t("program.loading") })).toBeTruthy();
    expect(screen.queryByText("NHK総合")).toBeNull();
  });

  it("error は再試行を出し、押すと onRetry が発火する", async () => {
    const onRetry = vi.fn();
    setup({ status: "error", onRetry });
    expect(await screen.findByText(t("program.error.title"))).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t("common.retry") }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("「現在」を押すと onNow が発火する", async () => {
    const onNow = vi.fn();
    setup({ onNow });
    fireEvent.click(await screen.findByRole("button", { name: t("program.now") }));
    expect(onNow).toHaveBeenCalledTimes(1);
  });

  it("channel type タブのクリックで onChangeChannelType が発火する", async () => {
    const onChangeChannelType = vi.fn();
    setup({ onChangeChannelType });
    fireEvent.click(await screen.findByText(t("program.channelType.BS")));
    expect(onChangeChannelType).toHaveBeenCalledWith("BS");
  });

  it("番組セルのクリックで onSelectProgram が発火する", async () => {
    const onSelectProgram = vi.fn();
    setup({ onSelectProgram });
    // 表示窓内の番組 (NHK総合 の番組) をクリックする。
    fireEvent.click(await screen.findByText("ニュース７"));
    expect(onSelectProgram).toHaveBeenCalledTimes(1);
    expect(onSelectProgram.mock.calls[0][0].name).toBe("ニュース７");
  });

  it("「現在」を押すと表の縦のスクロールだけ先頭へ戻る", async () => {
    const onNow = vi.fn();
    const { container } = setup({ onNow });
    await screen.findByText("NHK総合");
    const scroller = container.querySelector<HTMLElement>('[class*="scroll"]');
    expect(scroller).not.toBeNull();
    scroller!.scrollTop = 300;
    scroller!.scrollLeft = 120;
    fireEvent.click(screen.getByRole("button", { name: t("program.now") }));
    expect(onNow).toHaveBeenCalledTimes(1);
    expect(scroller!.scrollTop).toBe(0);
    expect(scroller!.scrollLeft).toBe(120);
  });

  describe("選んだ番組のセルを寄せる", () => {
    const original = Element.prototype.scrollIntoView;
    afterEach(() => {
      Element.prototype.scrollIntoView = original;
    });

    // props を外から差し替えられる入れ物。route の再描画 (番組の再取得・URL の変化) を真似る。
    let update: (next: Partial<Parameters<typeof Program>[0]>) => void = () => {};
    function Harness(props: { initial: Partial<Parameters<typeof Program>[0]> }) {
      const [extra, setExtra] = useState(props.initial);
      update = (next) => setExtra((prev) => ({ ...prev, ...next }));
      return (
        <Program
          status="ready"
          onRetry={() => {}}
          onNow={() => {}}
          services={sampleServices}
          programs={programs}
          recordingSchedules={sampleSchedules}
          targetDate={today}
          currentEpochMs={now}
          setTargetDate={() => {}}
          channelType="GR"
          onChangeChannelType={() => {}}
          onSelectProgram={() => {}}
          {...extra}
        />
      );
    }

    function mount(initial: Partial<Parameters<typeof Program>[0]>) {
      const scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      const view = renderWithRouter(<Harness initial={initial} />);
      return { scrollIntoView, view };
    }

    const cellOf = (container: HTMLElement, id: number) =>
      container.querySelector(`[data-program-id="${id}"]`);

    it("選んだ番組のセルを nearest で 1 回だけ寄せる。同じ id の再描画では寄せ直さない", async () => {
      const id = programs[0].id;
      const { scrollIntoView, view } = mount({ selectedProgramId: id });
      await screen.findByText("NHK総合");
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
      expect(scrollIntoView.mock.contexts[0]).toBe(cellOf(view.container, id));

      act(() => update({ programs: [...programs] }));
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });

    it("閉じて開き直すと、もう一度寄せる", async () => {
      const id = programs[0].id;
      const { scrollIntoView } = mount({ selectedProgramId: id });
      await screen.findByText("NHK総合");
      act(() => update({ selectedProgramId: undefined }));
      act(() => update({ selectedProgramId: id }));
      expect(scrollIntoView).toHaveBeenCalledTimes(2);
    });

    it("セルが無ければ寄せない", async () => {
      const { scrollIntoView } = mount({ selectedProgramId: -1 });
      await screen.findByText("NHK総合");
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it("番組が後から届いたら、その時点で寄せる", async () => {
      const id = programs[0].id;
      const { scrollIntoView } = mount({ selectedProgramId: id, programs: [] });
      await screen.findByText(t("program.channelType.GR"));
      expect(scrollIntoView).not.toHaveBeenCalled();
      act(() => update({ programs }));
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });
  });
});
