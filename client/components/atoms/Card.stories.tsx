import type { Meta, StoryObj } from "@storybook/react-vite";
import Card from "./Card.tsx";

const meta = {
  title: "atoms/Card",
  component: Card,
  args: { children: "カードの中身" },
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 長い文は面の幅で折り返す。 */
export const LongText: Story = {
  args: {
    children:
      "Discord の Incoming Webhook URL を設定すると、録画の登録・開始・終了・失敗・削除をチャンネルへ通知します。",
  },
};
