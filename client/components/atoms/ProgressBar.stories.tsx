import type { Meta, StoryObj } from "@storybook/react-vite";
import ProgressBar from "./ProgressBar.tsx";

const meta = {
  title: "atoms/ProgressBar",
  component: ProgressBar,
  args: { value: 0.5 },
  decorators: [
    (Story) => (
      <div style={{ width: 240 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProgressBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = { args: { value: 0 } };

export const Full: Story = { args: { value: 1 } };

/** 範囲外の値は 0..1 に丸める。 */
export const OutOfRange: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <ProgressBar value={-1} />
      <ProgressBar value={2} />
    </div>
  ),
};
