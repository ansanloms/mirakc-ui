import type { Meta, StoryObj } from "@storybook/react-vite";
import LiveCommentSettings from "./LiveCommentSettings.tsx";
import { sampleChannelGroups } from "../../lib/fixtures.ts";

const meta = {
  title: "templates/LiveCommentSettings",
  component: LiveCommentSettings,
  parameters: { layout: "fullscreen" },
  args: {
    status: "ready",
    onRetry: () => {},
    mappings: [
      {
        id: "a",
        channel: "27",
        assignments: [
          { source: "nicolive", channelId: "ch2646436" },
          { source: "nx-jikkyo", channelId: "jk1" },
        ],
        enabled: true,
        createdAt: 0,
      },
      {
        id: "b",
        channel: "26",
        assignments: [{ source: "nx-jikkyo", channelId: "jk2" }],
        enabled: false,
        createdAt: 0,
      },
    ],
    channels: sampleChannelGroups,
    regions: [{ id: "kanto", label: "関東" }],
    onApplyDefaults: () => {},
    onAdd: () => {},
    onEdit: () => {},
    onToggle: () => Promise.resolve(),
    onRemove: () => Promise.resolve(),
    onBackToSettings: () => {},
    onBack: () => {},
    onOpenWatch: () => {},
  },
} satisfies Meta<typeof LiveCommentSettings>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 一覧の読み込み中。見出しは出し、一覧が骨組みになる。 */
export const Loading: Story = {
  args: { status: "loading", mappings: undefined, channels: undefined },
};

/** 取得の失敗。「再試行」を出す。 */
export const Error: Story = {
  args: { status: "error", mappings: undefined, channels: undefined },
};

/** 割り当てが無い空状態。 */
export const Empty: Story = {
  args: { mappings: [] },
};
