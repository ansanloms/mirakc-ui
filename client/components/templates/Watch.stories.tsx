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
import { nowEpochMs, programProgress } from "../../lib/datetime.ts";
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

/** canvas: Watch */
export const Default: Story = {};

/** 局の一覧を取得中。canvas: WatchLoading */
export const Loading: Story = {
  args: { loading: true, service: undefined, program: undefined, channels: [] },
};

/** 局の一覧の取得に失敗。エラーと再試行を、視聴ページの中央に出す。 */
export const Error: Story = {
  args: { error: true, onRetry: () => {}, service: undefined, program: undefined, channels: [] },
};

/** canvas: WatchLive */
export const Live: Story = { args: { tab: "live" } };

/** 実況が未設定。この局に取得元の対応が無く、設定への案内を出す。canvas: WatchLiveEmpty */
export const LiveUnconfigured: Story = {
  args: { tab: "live", liveStatus: "unconfigured", liveSources: [], comments: [] },
};

/** 実況の接続が切れて再接続している。届いたコメントは残す。canvas: WatchLiveLost */
export const LiveDisconnected: Story = {
  args: { tab: "live", liveStatus: "disconnected" },
};

/** 実況に接続しているが、コメントが 0 件。canvas: WatchLiveQuiet */
export const LiveQuiet: Story = { args: { tab: "live", comments: [] } };

/** canvas: WatchInfo */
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

/** タブレット幅 (820)。1 列で、映像と番組情報の下にタブのパネルを置く。canvas: WatchTb */
export const Tablet: Story = { globals: { viewport: { value: "tablet" } } };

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
