import { userEvent, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import MappingCard from "./MappingCard.tsx";
import List from "../../molecules/List.tsx";
import { t } from "../../../locales/i18n.ts";
import { sampleChannelGroups } from "../../../lib/fixtures.ts";

const channel = sampleChannelGroups.find((c) => c.id === "27");

const meta = {
  title: "organisms/LiveComment/MappingCard",
  component: MappingCard,
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 640 }}>
        <List>
          <Story />
        </List>
      </div>
    ),
  ],
  args: {
    mapping: {
      id: "a",
      channel: "27",
      assignments: [
        { source: "nicolive", channelId: "ch2646436" },
        { source: "nx-jikkyo", channelId: "jk1" },
      ],
      enabled: true,
      createdAt: 0,
    },
    channel,
    onToggle: () => {},
    onEdit: () => {},
    onRemove: () => {},
  },
} satisfies Meta<typeof MappingCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 取得元 1 つだけ。 */
export const SingleSource: Story = {
  args: {
    mapping: {
      id: "b",
      channel: "27",
      assignments: [{ source: "nx-jikkyo", channelId: "jk1" }],
      enabled: true,
      createdAt: 0,
    },
  },
};

/** 停止中。 */
export const Disabled: Story = {
  args: {
    mapping: {
      id: "c",
      channel: "27",
      assignments: [{ source: "nicolive", channelId: "ch2646436" }],
      enabled: false,
      createdAt: 0,
    },
  },
};

/** 割り当てなし (チャンネルだけ登録)。 */
export const NoAssignments: Story = {
  args: {
    mapping: {
      id: "d",
      channel: "27",
      assignments: [],
      enabled: true,
      createdAt: 0,
    },
  },
};

/** 削除の確認中。行の中で末尾が入れ替わる。 */
export const Confirming: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByLabelText(t("liveComment.card.remove")));
  },
};
