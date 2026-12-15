import type { Meta, StoryObj } from "@storybook/react-vite";
import MappingRow from "./MappingRow.tsx";
import List from "../../molecules/List.tsx";
import { sampleChannelGroups } from "../../../lib/fixtures.ts";

const channel = sampleChannelGroups.find((c) => c.id === "27");

const meta = {
  title: "organisms/LiveComment/MappingRow",
  component: MappingRow,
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
      source: "nicolive",
      channelId: "ch2646436",
      enabled: true,
      createdAt: 0,
    },
    channel,
    onToggle: () => {},
    onEdit: () => {},
    onRemove: () => {},
  },
} satisfies Meta<typeof MappingRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** NX-Jikkyo。 */
export const NxJikkyo: Story = {
  args: {
    mapping: {
      id: "b",
      channel: "27",
      source: "nx-jikkyo",
      channelId: "jk1",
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
      source: "nicolive",
      channelId: "ch2646436",
      enabled: false,
      createdAt: 0,
    },
  },
};
