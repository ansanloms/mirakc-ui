import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import SearchTemplate from "./Search.tsx";
import { buildUpcoming } from "../../lib/keyword-preview.ts";
import { groupByDay } from "../../lib/program-search.ts";
import { buildRecordingSchedules, sampleServices } from "../../lib/fixtures.ts";
import { formatMonthDayWeekday } from "../../lib/datetime.ts";
import { renderWithRouter } from "../../lib/test-router.tsx";
import { t } from "../../locales/i18n.ts";

const now = Temporal.Instant.from("2026-06-10T12:00:00Z").epochMilliseconds;
const schedules = buildRecordingSchedules(now);
const found = buildUpcoming(
  schedules.map((s) => s.program),
  sampleServices,
  now,
).map((u) => u.program);
const groups = groupByDay(found, now);

async function setup(override: Partial<Parameters<typeof SearchTemplate>[0]> = {}) {
  const props = {
    status: "ready" as const,
    onRetry: vi.fn(),
    query: "ニュース",
    groups,
    services: sampleServices,
    schedules,
    currentEpochMs: now,
    onSelect: vi.fn(),
    keywordLinkProps: { to: "/recordings/keywords/new", search: { keyword: "ニュース" } } as const,
    ...override,
  };
  const view = renderWithRouter(<SearchTemplate {...props} />);
  await screen.findByRole("main");
  return { ...view, props };
}

const addKeyword = (query: string) => t("search.addKeyword", { query });

describe("Search template", () => {
  it("件数の行を role=status で出す", async () => {
    await setup();
    expect(screen.getByRole("status").textContent).toBe(
      t("search.summary", { query: "ニュース", num: found.length }),
    );
  });

  it("日ごとの節に分け、今日の節は「今日」、それ以外は月日と曜日の見出しにする", async () => {
    await setup();
    const headings = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(headings).toHaveLength(groups.length);
    expect(headings[0]).toBe(t("search.today"));
    for (const [i, group] of groups.slice(1).entries()) {
      expect(headings[i + 1]).toBe(formatMonthDayWeekday(group.dayEpochMs));
    }
  });

  it("節の中の行が、渡された順に並ぶ", async () => {
    await setup();
    const sections = screen.getAllByRole("heading", { level: 3 }).map((h) => h.closest("section")!);
    sections.forEach((section, i) => {
      const titles = within(section)
        .getAllByRole("listitem")
        .map((li) => li.querySelector("button")!.textContent!);
      expect(titles).toHaveLength(groups[i].programs.length);
      groups[i].programs.forEach((p, j) => expect(titles[j]).toContain(p.name));
    });
  });

  it("予約がある番組にだけ、状態のバッジを出す", async () => {
    await setup({ schedules: schedules.filter((s) => s.state === "recording") });
    expect(screen.getAllByText(t("program.recordingStatus.recording"))).toHaveLength(1);
    expect(screen.queryByText(t("program.recordingStatus.scheduled"))).toBeNull();
  });

  it("行を押すと onSelect に番組が渡る", async () => {
    const { props } = await setup();
    fireEvent.click(screen.getByText("サッカー中継"));
    expect(props.onSelect).toHaveBeenCalledWith(found.find((p) => p.name === "サッカー中継"));
  });

  it("末尾に、検索語でキーワード録画を作るリンクを出す", async () => {
    await setup();
    const link = screen.getByRole("link", { name: addKeyword("ニュース") });
    expect(link.getAttribute("href")).toBe(
      "/recordings/keywords/new?keyword=%E3%83%8B%E3%83%A5%E3%83%BC%E3%82%B9",
    );
    expect(link.getAttribute("aria-current")).toBeNull();
  });

  it("検索語が空なら、status に関わらず入力を促す表示だけを出す", async () => {
    for (const status of ["ready", "loading", "error"] as const) {
      const { unmount } = await setup({ status, query: "  ", groups: [] });
      expect(screen.getByText(t("search.prompt.title"))).toBeTruthy();
      expect(screen.queryByRole("status")).toBeNull();
      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.queryByRole("link", { name: /キーワード録画/ })).toBeNull();
      unmount();
    }
  });

  it("0 件なら、一致なしの表示とキーワード録画のリンクを出し、件数の行は出さない", async () => {
    await setup({ query: "存在しない番組", groups: [] });
    expect(screen.getByText(t("search.noResults.title", { query: "存在しない番組" }))).toBeTruthy();
    expect(screen.getByText(t("search.noResults.description"))).toBeTruthy();
    expect(screen.getByRole("link", { name: addKeyword("存在しない番組") })).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("loading は骨組みを出し、結果も空の表示も出さない", async () => {
    await setup({ status: "loading", groups: [] });
    expect(screen.getByRole("status", { name: t("common.loading") })).toBeTruthy();
    expect(screen.queryByText(t("search.prompt.title"))).toBeNull();
    expect(screen.queryByRole("link", { name: addKeyword("ニュース") })).toBeNull();
  });

  it("error は取得失敗を出し、再試行で onRetry が発火する", async () => {
    const { props } = await setup({ status: "error", groups: [] });
    expect(screen.getByRole("alert").textContent).toContain(t("search.loadFailed"));
    fireEvent.click(screen.getByRole("button", { name: t("common.retry") }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("検索語の前後の空白は表示から落とす", async () => {
    await setup({ query: "  ニュース " });
    expect(screen.getByRole("status").textContent).toContain("「ニュース」");
  });

  it("children (番組詳細の置き場) を描画する", async () => {
    await setup({ children: <div data-testid="detail-slot">detail</div> });
    expect(screen.getByTestId("detail-slot")).toBeTruthy();
  });
});
