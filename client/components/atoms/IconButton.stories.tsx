import type { Meta, StoryObj } from "@storybook/react-vite";
import IconButton from "./IconButton.tsx";

const meta = {
  title: "atoms/IconButton",
  component: IconButton,
  args: { icon: "chevron-left", label: "前の日" },
} satisfies Meta<typeof IconButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Line: Story = { args: { variant: "line" } };
export const Danger: Story = { args: { icon: "trash-2", label: "削除", danger: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Theme: Story = {
  args: { icon: "moon", label: "テーマ切替", variant: "line" },
};

/** plain / line と無効を並べる。 */
export const Variants: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12, padding: 24 }}>
      <IconButton icon="pencil" label="編集" />
      <IconButton icon="trash-2" label="削除" />
      <IconButton icon="tv" label="視聴" variant="line" />
      <IconButton icon="settings" label="設定" variant="line" />
      <IconButton icon="pencil" label="編集" disabled />
      <IconButton icon="settings" label="設定" variant="line" disabled />
    </div>
  ),
};
