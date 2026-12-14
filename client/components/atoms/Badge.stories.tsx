import type { Meta, StoryObj } from "@storybook/react-vite";
import Badge from "./Badge.tsx";

const meta = {
  title: "atoms/Badge",
  component: Badge,
  args: { children: "任意" },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Reserved: Story = { args: { variant: "reserved", children: "必須" } };

export const Small: Story = { args: { size: "sm", children: "任意" } };

/** 6 つの色を並べる。 */
export const Variants: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <Badge>default</Badge>
      <Badge variant="reserved">reserved</Badge>
      <Badge variant="recording">recording</Badge>
      <Badge variant="ok">ok</Badge>
      <Badge variant="fail">fail</Badge>
      <Badge variant="warn">warn</Badge>
    </div>
  ),
};
