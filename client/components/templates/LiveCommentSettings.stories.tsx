import { userEvent, within } from "storybook/test";
import { t } from "../../locales/i18n.ts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import LiveCommentSettings from "./LiveCommentSettings.tsx";
import { sampleChannelGroups } from "../../lib/fixtures.ts";
import { withContentFrame, withRouter } from "../../lib/storybook.tsx";

const meta = {
  title: "templates/LiveCommentSettings",
  component: LiveCommentSettings,
  parameters: { layout: "fullscreen" },
  decorators: [withContentFrame, withRouter],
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

/** 先頭の行の削除を押して、確認のダイアログを開いたところ。 */
export const RemoveConfirm: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getAllByLabelText(t("liveComment.card.remove"))[0]);
  },
};

/** 確定を押して、結果を待っているところ。両方のボタンが無効になる。 */
export const RemovePending: Story = {
  args: { onRemove: () => new Promise(() => {}) },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getAllByLabelText(t("liveComment.card.remove"))[0]);
    await userEvent.click(
      within(within(canvasElement).getByRole("dialog")).getByRole("button", {
        name: t("liveComment.card.remove"),
      }),
    );
  },
};
