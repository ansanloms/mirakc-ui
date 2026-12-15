import type { Meta, StoryObj } from "@storybook/react-vite";
import SearchTemplate from "./Search.tsx";
import ProgramDetailPanel from "../organisms/Program/DetailPanel.tsx";
import { buildUpcoming } from "../../lib/keyword-preview.ts";
import {
  groupByDay,
  groupSchedulesByDay,
  searchPrograms,
  searchReserved,
} from "../../lib/program-search.ts";
import {
  buildRecordingHistory,
  buildRecordingSchedules,
  DEMO_BASE_MS,
  demoPrograms,
  demoSchedules,
  demoServices,
  sampleServices,
} from "../../lib/fixtures.ts";
import { nowEpochMs, zonedFromEpochMs } from "../../lib/datetime.ts";
import { withContentFrame, withRouter } from "../../lib/storybook.tsx";

const now = nowEpochMs();
const schedules = buildRecordingSchedules(now);
// 検索そのものは route の仕事。ここでは、日をまたぐ 5 件の結果を渡す。
const found = buildUpcoming(
  schedules.map((s) => s.program),
  sampleServices,
  now,
).map((u) => u.program);
const groups = groupByDay(found, now);
const reservedAll = searchReserved(schedules, buildRecordingHistory(now), "");
const reservedNews = searchReserved(schedules, undefined, "ニュース");

const meta = {
  title: "templates/Search",
  component: SearchTemplate,
  parameters: { layout: "fullscreen" },
  decorators: [withContentFrame, withRouter],
  args: {
    status: "ready",
    onRetry: () => {},
    query: "ニュース",
    filter: "all",
    onFilterChange: () => {},
    allCount: found.length,
    reservedCount: reservedNews.length,
    groups,
    reservedGroups: groupSchedulesByDay(reservedNews),
    services: sampleServices,
    schedules,
    currentEpochMs: now,
    onSelect: () => {},
    keywordLinkProps: { to: "/recordings/keywords/new", search: { keyword: "ニュース" } },
  },
} satisfies Meta<typeof SearchTemplate>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 結果あり。日ごとの節に分かれ、予約がある番組には状態のバッジが付く。末尾にキーワード録画へのリンクが出る。 */
export const Default: Story = {};

/** 検索語が空。結果の代わりに、入力を促す表示を出す。 */
export const Prompt: Story = { args: { query: "", groups: [] } };

/** 一致する番組が無い。同じ検索語でキーワード録画にするリンクを出す。 */
export const NoResults: Story = { args: { query: "存在しない番組", groups: [] } };

/** 「録画予約」。検索語が空で、全部の状態の予約 (履歴を含む) を開始の新しい順に並べる。「すべて」の件数は出さない。 */
export const Reserved: Story = {
  args: {
    filter: "reserved",
    query: "",
    reservedCount: reservedAll.length,
    groups: [],
    reservedGroups: groupSchedulesByDay(reservedAll),
  },
  render: (args) => <SearchTemplate {...args} allCount={undefined} />,
};

/** 「録画予約」を検索語で絞った結果。 */
export const ReservedFiltered: Story = { args: { filter: "reserved" } };

/** 「録画予約」で一致する予約が無い。 */
export const ReservedNoResults: Story = {
  args: { filter: "reserved", query: "存在しない番組", reservedCount: 0, reservedGroups: [] },
};

/** 「録画予約」で、予約がひとつも無い (検索語なし)。 */
export const ReservedEmpty: Story = {
  args: {
    filter: "reserved",
    query: "",
    reservedCount: 0,
    reservedGroups: [],
  },
  render: (args) => <SearchTemplate {...args} allCount={undefined} />,
};

/** 取得中。 */
export const Loading: Story = { args: { status: "loading", groups: [] } };

/** 取得に失敗した。 */
export const LoadFailed: Story = { args: { status: "error", groups: [] } };

/** 検索語が長い。件数の行とリンクが折り返す。 */
export const LongQuery: Story = {
  args: {
    query:
      "【新】連続ドラマ「よあけの街で君を待つ」第12話 最終回スペシャル 拡大 90 分 ～ 二人が選んだ未来 ～",
  },
};

/** 検索語が長く、一致が無い。 */
export const LongQueryNoResults: Story = { args: { ...LongQuery.args, groups: [] } };

/** 番組詳細のパネルを開いた状態 (幅 1440)。結果の右端に重なる。結果は重なる分だけ左へ避ける。 */
export const PanelOpen: Story = {
  render: (args) => (
    <SearchTemplate {...args}>
      <ProgramDetailPanel
        open
        modal={false}
        program={schedules[0].program}
        service={sampleServices[0]}
        recordingSchedule={schedules[0]}
        addRecordingSchedule={() => {}}
        removeRecordingSchedule={() => {}}
        loading={false}
        currentDate={zonedFromEpochMs(now)}
        onClose={() => {}}
      />
    </SearchTemplate>
  ),
};

/** 番組詳細のシートを開いた状態 (幅 800・390)。右端に付く全高のパネルで、幕が出る。 */
export const SheetOpen: Story = {
  render: (args) => (
    <SearchTemplate {...args}>
      <ProgramDetailPanel
        open
        modal
        program={schedules[0].program}
        service={sampleServices[0]}
        recordingSchedule={schedules[0]}
        addRecordingSchedule={() => {}}
        removeRecordingSchedule={() => {}}
        loading={false}
        currentDate={zonedFromEpochMs(now)}
        onClose={() => {}}
      />
    </SearchTemplate>
  ),
};

/**
 * README スクリーンショット用 (架空の局・番組のみ)。固定基準時刻に揃えて、開いた時刻に依らず
 * 常に同じ結果・同じ日の見出しになるようにする。
 */
export const Demo: Story = {
  args: {
    query: "ナイト",
    services: demoServices,
    schedules: demoSchedules,
    currentEpochMs: DEMO_BASE_MS,
    keywordLinkProps: { to: "/recordings/keywords/new", search: { keyword: "ナイト" } },
    groups: groupByDay(
      searchPrograms(buildUpcoming(demoPrograms, demoServices, DEMO_BASE_MS), "ナイト"),
      DEMO_BASE_MS,
    ),
  },
};
