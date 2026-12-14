import type { Meta, StoryObj } from "@storybook/react-vite";
import Badge from "../atoms/Badge.tsx";
import ListRow from "./ListRow.tsx";

const meta = {
  title: "molecules/ListRow",
  component: ListRow,
  args: { title: "録画の開始", caption: "録画が始まったとき通知します。" },
  decorators: [
    (Story) => (
      <ul style={{ margin: 0, padding: 24, maxWidth: 640, listStyle: "none" }}>
        <Story />
      </ul>
    ),
  ],
} satisfies Meta<typeof ListRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TitleOnly: Story = { args: { caption: undefined } };

export const WithTrailing: Story = {
  args: { trailing: <Badge>任意</Badge> },
};
