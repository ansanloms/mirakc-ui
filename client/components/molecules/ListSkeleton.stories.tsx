import type { Meta, StoryObj } from "@storybook/react-vite";
import ListSkeleton from "./ListSkeleton.tsx";

const meta = {
  title: "molecules/ListSkeleton",
  component: ListSkeleton,
  args: { rows: 3, label: "読み込み中" },
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ListSkeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SingleRow: Story = { args: { rows: 1 } };
