import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import RecordingsTemplate from "./Recordings.tsx";
import {
  buildRecordingHistory,
  buildRecordingSchedules,
  sampleServices,
} from "../../lib/fixtures.ts";
import { renderWithRouter } from "../../lib/test-router.tsx";
import { t } from "../../locales/i18n.ts";

const now = Temporal.Instant.from("2026-06-10T12:00:00Z").epochMilliseconds;
const schedules = buildRecordingSchedules(now);
// recording: ニュース７ / scheduled: サッカー中継, クローズアップ現代 / tracking: 報道ステーション
// rescheduling: ミュージックステーション / finished: ドキュメント72時間 / failed: BSドキュメンタリー
const nameOf = (state: string) => schedules.find((s) => s.state === state)!.program.name!;

async function setup(override: Partial<Parameters<typeof RecordingsTemplate>[0]> = {}) {
  const props = {
    status: "ready" as const,
    onRetry: vi.fn(),
    schedules,
    services: sampleServices,
    currentEpochMs: now,
    onSelect: vi.fn(),
    onCancel: vi.fn(() => Promise.resolve()),
    onOpenProgramGuide: vi.fn(),
    ...override,
  };
  const view = renderWithRouter(<RecordingsTemplate {...props} />);
  await screen.findByRole("navigation", { name: t("recordings.tabsLabel") });
  return { ...view, props };
}

/** 一覧の中の、行の題の並び。 */
function titlesIn(section: string): string[] {
  const heading = screen.getByRole("heading", { name: section });
  const list = heading.closest("section")!.querySelector("ul")!;
  return within(list)
    .getAllByRole("listitem")
    .map((li) => li.querySelector("button")!.textContent!);
}

describe("Recordings template", () => {
  it("「これから」は開始時刻の昇順、「終了」は降順で並べる", async () => {
    await setup();
    const upcoming = titlesIn(t("recordings.section.upcoming"));
    expect(upcoming.map((s) => s.slice(0, 4))).toEqual(
      [
        nameOf("recording"),
        "サッカー中継",
        "クローズアップ現代",
        nameOf("tracking"),
        nameOf("rescheduling"),
      ].map((s) => s.slice(0, 4)),
    );
    const finished = titlesIn(t("recordings.section.finished"));
    expect(finished.map((s) => s.slice(0, 4))).toEqual(
      [nameOf("finished"), nameOf("failed")].map((s) => s.slice(0, 4)),
    );
  });

  it("履歴を「終了」に足し、予約と同じ番組は 1 つにして、新しい順に並べる", async () => {
    await setup({ history: buildRecordingHistory(now) });
    const names = titlesIn(t("recordings.section.finished")).map((s) => s.slice(0, 4));
    expect(names).toEqual(
      [nameOf("finished"), nameOf("failed"), "プロ野球ハイライト", "世界ふれあい紀行"].map((s) =>
        s.slice(0, 4),
      ),
    );
    // 重なった番組は履歴の理由が出る (予約側の理由は出ない)。
    expect(screen.getByText(t("recordings.failedReason.start-recording-failed"))).toBeTruthy();
    expect(screen.queryByText(t("recordings.failedReason.removed-from-epg"))).toBeNull();
    expect(screen.getByText(t("recordings.failedReason.io-error"))).toBeTruthy();
  });

  it("履歴が無ければ予約の理由を出す", async () => {
    await setup();
    expect(screen.getByText(t("recordings.failedReason.removed-from-epg"))).toBeTruthy();
  });

  it("予約が 0 件でも履歴があれば空の表示を出さず、「終了」を出す", async () => {
    await setup({ schedules: [], history: buildRecordingHistory(now) });
    expect(screen.queryByText(t("recordings.empty.title"))).toBeNull();
    expect(screen.getByRole("heading", { name: t("recordings.section.finished") })).toBeTruthy();
  });

  it("終了が無ければ「終了」の節を出さず、「これから」が無ければ「これから」を出さない", async () => {
    const view = await setup({
      schedules: schedules.filter((s) => s.state !== "finished" && s.state !== "failed"),
    });
    expect(screen.queryByRole("heading", { name: t("recordings.section.finished") })).toBeNull();
    view.unmount();

    await setup({
      schedules: schedules.filter((s) => s.state === "finished" || s.state === "failed"),
    });
    expect(screen.queryByRole("heading", { name: t("recordings.section.upcoming") })).toBeNull();
    expect(screen.getByRole("heading", { name: t("recordings.section.finished") })).toBeTruthy();
  });

  it("録画中と終了した予約には「取り消す」を出さない", async () => {
    await setup();
    // 取り消せるのは scheduled 2 件・tracking 1 件・rescheduling 1 件。
    expect(screen.getAllByRole("button", { name: t("recordings.cancel") })).toHaveLength(4);
  });

  it("行を押すと onSelect に予約が渡る", async () => {
    const { props } = await setup();
    fireEvent.click(screen.getByText("サッカー中継"));
    expect(props.onSelect).toHaveBeenCalledWith(
      schedules.find((s) => s.program.name === "サッカー中継"),
    );
  });

  it("予約が 0 件なら空の表示を出し、「番組表を開く」で onOpenProgramGuide が発火する", async () => {
    const { props } = await setup({ schedules: [] });
    expect(screen.getByText(t("recordings.empty.title"))).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t("recordings.openProgramGuide") }));
    expect(props.onOpenProgramGuide).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("heading", { name: t("recordings.section.upcoming") })).toBeNull();
  });

  it("loading は骨組みを出し、空の表示は出さない", async () => {
    await setup({ status: "loading", schedules: undefined });
    expect(screen.getByRole("status", { name: t("common.loading") })).toBeTruthy();
    expect(screen.queryByText(t("recordings.empty.title"))).toBeNull();
  });

  it("error は取得失敗を出し、再試行で onRetry が発火する", async () => {
    const { props } = await setup({ status: "error", schedules: undefined });
    expect(screen.getByRole("alert").textContent).toContain(t("recordings.loadFailed"));
    expect(screen.queryByText(t("recordings.empty.title"))).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t("common.retry") }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("局の一覧が無くても予約を出す (局名は出さない)", async () => {
    await setup({ services: undefined });
    expect(screen.getByText("サッカー中継")).toBeTruthy();
    expect(screen.queryByText(sampleServices[2].name)).toBeNull();
  });

  it("取り消しは確認のダイアログを挟み、キャンセルでは onCancel を呼ばない", async () => {
    const { props } = await setup();
    const dialog = screen.getByRole("dialog", { hidden: true }) as HTMLDialogElement;
    expect(dialog.open).toBe(false);

    fireEvent.click(screen.getAllByRole("button", { name: t("recordings.cancel") })[0]);
    expect(dialog.open).toBe(true);
    expect(
      within(dialog).getByText(t("recordings.cancelDialog.title", { name: "サッカー中継" })),
    ).toBeTruthy();
    expect(props.onCancel).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: t("common.cancel") }));
    expect(dialog.open).toBe(false);
    expect(props.onCancel).not.toHaveBeenCalled();
  });

  it("確定すると onCancel が予約付きで呼ばれ、結果が返るまで両方のボタンを無効にして、成功のトーストを出す", async () => {
    let resolve: () => void = () => {};
    const { props } = await setup({
      onCancel: vi.fn(() => new Promise<void>((r) => (resolve = r))),
    });
    fireEvent.click(screen.getAllByRole("button", { name: t("recordings.cancel") })[0]);
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    fireEvent.click(within(dialog).getByRole("button", { name: t("recordings.cancel") }));
    expect(props.onCancel).toHaveBeenCalledWith(
      schedules.find((s) => s.program.name === "サッカー中継"),
    );
    for (const button of within(dialog).getAllByRole("button", { name: /./ })) {
      if (button.closest("footer")) {
        expect((button as HTMLButtonElement).disabled).toBe(true);
      }
    }

    resolve();
    expect(await screen.findByText(t("recordings.toast.cancelled"))).toBeTruthy();
    await waitFor(() => expect(dialog.open).toBe(false));
  });

  it("取り消しに失敗すると失敗のトーストが role=alert で出て、確認は閉じる", async () => {
    await setup({ onCancel: vi.fn(() => Promise.reject(new Error("ng"))) });
    fireEvent.click(screen.getAllByRole("button", { name: t("recordings.cancel") })[0]);
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    fireEvent.click(within(dialog).getByRole("button", { name: t("recordings.cancel") }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      t("recordings.toast.cancelFailed"),
    );
    await waitFor(() => expect(dialog.open).toBe(false));
  });

  it("children (番組詳細の置き場) を描画する", async () => {
    await setup({ children: <div data-testid="detail-slot">detail</div> });
    expect(screen.getByTestId("detail-slot")).toBeTruthy();
  });
});
