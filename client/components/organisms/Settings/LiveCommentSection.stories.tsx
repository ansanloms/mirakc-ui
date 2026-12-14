import { userEvent, within } from "storybook/test";
import { t } from "../../../locales/i18n.ts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import LiveCommentSection from "./LiveCommentSection.tsx";
import { sampleChannelGroups } from "../../../lib/fixtures.ts";

const meta = {
  title: "organisms/Settings/LiveCommentSection",
  component: LiveCommentSection,
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
  args: {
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
    onApplyDefaults: () => Promise.resolve({ added: 2, failed: false }),
    onAdd: () => {},
    onEdit: () => {},
    onToggle: () => Promise.resolve(),
    onRemove: () => Promise.resolve(),
    onToast: () => {},
  },
} satisfies Meta<typeof LiveCommentSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 割り当てが無い空状態。 */
export const Empty: Story = {
  args: { mappings: [] },
};

/** 局名が長く、サービスが引けない行を含む。 */
export const LongName: Story = {
  args: {
    mappings: [
      {
        id: "x",
        channel: "99",
        assignments: [
          { source: "nicolive", channelId: "ch2646436" },
          { source: "nx-jikkyo", channelId: "jk1" },
        ],
        enabled: true,
        createdAt: 0,
      },
    ],
    channels: [
      {
        ...sampleChannelGroups[0],
        id: "99",
        name: "とても長い名前の放送局のチャンネル名がここに入るときの折り返しを確かめる",
      },
    ],
  },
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

/** 地域の既定値の追加を開いたところ。 */
export const DefaultsOpen: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText(t("liveComment.defaults.button")));
  },
};

/** 既定値の追加の結果を待っているところ。操作は無効になる。 */
export const DefaultsApplying: Story = {
  args: { applyingDefaults: true },
};
