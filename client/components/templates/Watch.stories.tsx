import type { Meta, StoryObj } from "@storybook/react-vite";
import WatchTemplate from "./Watch.tsx";
import { withContentFrame, withRouter } from "../../lib/storybook.tsx";
import type { components } from "../../lib/api/schema.d.ts";
import {
  DEMO_BASE_MS,
  demoPrograms,
  demoServices,
  sampleLiveComments,
  samplePrograms,
  sampleServices,
} from "../../lib/fixtures.ts";
import { nowEpochMs, programProgress, zonedFromEpochMs } from "../../lib/datetime.ts";
import ProgramDetailPanel from "../organisms/Program/DetailPanel.tsx";
import type { ChannelEntry } from "../organisms/Watch/SelectTab.tsx";

type Service = components["schemas"]["MirakurunService"];
type Program = components["schemas"]["MirakurunProgram"];

/** 放送中番組付きの選局リストを組む (GR のみ)。`now` は放送中判定・進行率の基準。 */
function buildChannels(services: Service[], programs: Program[], now: number): ChannelEntry[] {
  return services
    .filter((s) => s.channel.type === "GR")
    .map((service) => {
      const program = programs.find(
        (p) =>
          p.networkId === service.networkId &&
          p.serviceId === service.serviceId &&
          p.startAt <= now &&
          now < p.startAt + p.duration,
      );
      const nextProgram = program
        ? programs.find(
            (p) =>
              p.networkId === service.networkId &&
              p.serviceId === service.serviceId &&
              p.startAt === program.startAt + program.duration,
          )
        : undefined;
      return {
        service,
        program,
        nextProgram,
        progress: program ? programProgress(program, now) : 0,
      };
    });
}

const channels = buildChannels(sampleServices, samplePrograms, nowEpochMs());
const activeService = channels[0]?.service;
const activeProgram = channels[0]?.program;

// README スクリーンショット用 (架空の局・番組のみ)。固定基準時刻に揃えて、開いた
// 時刻に依らず常に同じ放送中番組・進行率になるようにする。
const demoChannels = buildChannels(demoServices, demoPrograms, DEMO_BASE_MS);
const demoActiveService = demoChannels[0]?.service;
const demoActiveProgram = demoChannels[0]?.program;

const meta = {
  title: "templates/Watch",
  component: WatchTemplate,
  parameters: { layout: "fullscreen" },
  decorators: [withContentFrame, withRouter],
  args: {
    streamUrl: undefined,
    audioTrackIndex: 0,
    onAudioTrackChange: () => {},
    audios: [],
    quality: "720p",
    onQualityChange: () => {},
    captionVisible: true,
    onCaptionToggle: () => {},
    serviceSelectedAt: 0,
    program: activeProgram,
    service: activeService,
    now: nowEpochMs(),
    onOpenProgramDetail: () => {},
    channelType: "GR",
    onChangeChannelType: () => {},
    channels,
    activeServiceId: activeService?.id,
    onSelectService: () => {},
    tab: "select",
    onChangeTab: () => {},
    comments: sampleLiveComments,
    liveStatus: "connected",
    liveSources: ["nicolive", "nx-jikkyo"],
    onReconnectLive: () => {},
    settingsLinkProps: { to: "/settings" },
  },
} satisfies Meta<typeof WatchTemplate>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Live: Story = { args: { tab: "live" } };
export const Info: Story = { args: { tab: "info" } };
export const InfoLongExtended: Story = {
  args: {
    tab: "info",
    program: activeProgram && {
      ...activeProgram,
      description: "番組の内容。".repeat(30),
      extended: Object.fromEntries(
        Array.from({ length: 12 }, (_, i) => [`項目${i + 1}`, "長い詳細情報の本文。".repeat(6)]),
      ) as unknown as Program["extended"],
    },
  },
};
export const InfoNoProgram: Story = { args: { tab: "info", program: undefined } };

/** README スクリーンショット用 (選局タブ・架空の局/番組のみ)。 */
export const Demo: Story = {
  args: {
    // service を渡すことで「チャンネルを選択してください」ではなくプレイヤー面
    // (ジャンル色のステージ) を表示する。streamUrl は無し = 実映像は出さない。
    program: demoActiveProgram,
    service: demoActiveService,
    channels: demoChannels,
    activeServiceId: demoActiveService?.id,
    comments: sampleLiveComments,
    now: DEMO_BASE_MS,
  },
};

/** README スクリーンショット用 (番組詳細のパネルを開いた形・架空の局/番組のみ)。 */
export const DemoInfo: Story = {
  args: {
    ...Demo.args,
    now: DEMO_BASE_MS,
    children: demoActiveProgram && (
      <ProgramDetailPanel
        program={demoActiveProgram}
        service={demoActiveService}
        addRecordingSchedule={() => {}}
        removeRecordingSchedule={() => {}}
        loading={false}
        open
        modal={false}
        onClose={() => {}}
        currentDate={zonedFromEpochMs(DEMO_BASE_MS)}
      />
    ),
  },
};
