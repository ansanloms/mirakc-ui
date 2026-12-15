import type { Meta, StoryObj } from "@storybook/react-vite";
import RowActions from "./RowActions.tsx";

const meta = {
  title: "molecules/RowActions",
  component: RowActions,
  args: {
    editLabel: "編集",
    removeLabel: "削除",
    onEdit: () => {},
    onRemove: () => {},
  },
  decorators: [
    (Story) => (
      <div style={{ display: "flex", padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RowActions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 更新中。2 つとも押せない。 */
export const Disabled: Story = { args: { disabled: true } };
