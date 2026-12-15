import type { Meta, StoryObj } from "@storybook/react-vite";
import ProgramTemplate from "./Program.tsx";
import ProgramDetailPanel from "../organisms/Program/DetailPanel.tsx";
import { withContentFrame, withRouter } from "../../lib/storybook.tsx";
import { nowEpochMs, nowZoned, zonedFromEpochMs } from "../../lib/datetime.ts";
import {
  DEMO_BASE_MS,
  demoFeaturedProgram,
  demoFeaturedService,
  demoPrograms,
  demoSchedules,
  demoServices,
  samplePrograms,
  sampleSchedules,
  sampleServices,
} from "../../lib/fixtures.ts";

const meta = {
  title: "templates/Program",
  component: ProgramTemplate,
  parameters: { layout: "fullscreen" },
  decorators: [withContentFrame, withRouter],
  args: {
    status: "ready",
    onRetry: () => {},
    onNow: () => {},
    services: sampleServices,
    programs: samplePrograms,
    recordingSchedules: sampleSchedules,
    targetDate: nowZoned(),
    currentEpochMs: nowEpochMs(),
    setTargetDate: () => {},
    channelType: "GR",
    onChangeChannelType: () => {},
    onSelectProgram: () => {},
  },
} satisfies Meta<typeof ProgramTemplate>;

export default meta;

type Story = StoryObj<typeof meta>;

/** canvas: Main */
export const Default: Story = {};

/** BS タブ選択時。 */
export const BS: Story = { args: { channelType: "BS" } };

/** 該当する放送局が無い (State を親いっぱいに出す)。canvas: GuideEmpty */
export const Empty: Story = { args: { services: [] } };

/** 該当する放送局が無い (BS)。 */
export const EmptyBS: Story = { args: { services: [], channelType: "BS" } };

/** 局はあるが番組が 0 件 (mirakc の起動直後など)。ツールバーは残し、本体に空の表示を出す。canvas: GuideNoPrograms */
export const NoPrograms: Story = { args: { programs: [] } };

/** 取得中。表の骨組みを出す。canvas: GuideLoading */
export const Loading: Story = { args: { status: "loading" } };

/** 取得に失敗した。再試行を出す。canvas: GuideError */
export const Error: Story = { args: { status: "error" } };

// README スクリーンショット用の共有 args。架空の局・番組のみ (実 TV 情報を出さない)。
// 番組・グリッド原点・現在時刻ラインを固定基準時刻 (DEMO_BASE_MS) に揃え、開いた時刻に
// 依らず常に同じ見た目になるようにする。
const demoNow = zonedFromEpochMs(DEMO_BASE_MS);
const demoArgs = {
  services: demoServices,
  programs: demoPrograms,
  recordingSchedules: demoSchedules,
  targetDate: demoNow,
  currentEpochMs: DEMO_BASE_MS,
};

/**
 * README スクリーンショット用 (番組表)。実データ近似のジャンル配色・ARIB 記号
 * バッジ・放送中ラインを含む。
 */
export const Demo: Story = { args: demoArgs };

/**
 * README スクリーンショット用 (番組詳細ページ)。番組表の横に番組詳細のパネルを
 * 重ねた、実ページと同じ合成。放送中の番組 (あらすじ・出演者つき) を表示する。
 */
export const DemoDetail: Story = {
  args: demoArgs,
  render: (args) => (
    <ProgramTemplate {...args}>
      <ProgramDetailPanel
        open
        modal={false}
        program={demoFeaturedProgram}
        service={demoFeaturedService}
        recordingSchedule={undefined}
        addRecordingSchedule={() => {}}
        removeRecordingSchedule={() => {}}
        loading={false}
        currentEpochMs={DEMO_BASE_MS}
        onClose={() => {}}
      />
    </ProgramTemplate>
  ),
};

/**
 * 番組詳細のパネルを開いた状態 (幅 1440)。表の右端に重なり、表はパネルの幅だけ右を空ける。
 * canvas: Detail
 */
export const PanelOpen: Story = {
  globals: { viewport: { value: "pc" } },
  args: { programs: samplePrograms },
  render: (args) => (
    <ProgramTemplate {...args}>
      <ProgramDetailPanel
        open
        modal={false}
        program={samplePrograms[2]}
        service={sampleServices[0]}
        recordingSchedule={sampleSchedules[0]}
        addRecordingSchedule={() => {}}
        removeRecordingSchedule={() => {}}
        loading={false}
        currentEpochMs={args.currentEpochMs}
        onClose={() => {}}
      />
    </ProgramTemplate>
  ),
};

/**
 * 番組詳細のシートを開いた状態 (幅 390)。下に付き、幕が出る。
 * canvas: DetailSp
 */
export const SheetOpen: Story = {
  globals: { viewport: { value: "mobile" } },
  args: { programs: samplePrograms },
  render: (args) => (
    <ProgramTemplate {...args}>
      <ProgramDetailPanel
        open
        modal
        program={samplePrograms[2]}
        service={sampleServices[0]}
        recordingSchedule={sampleSchedules[0]}
        addRecordingSchedule={() => {}}
        removeRecordingSchedule={() => {}}
        loading={false}
        currentEpochMs={args.currentEpochMs}
        onClose={() => {}}
      />
    </ProgramTemplate>
  ),
};
