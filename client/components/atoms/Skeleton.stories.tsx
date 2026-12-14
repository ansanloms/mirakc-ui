import type { Meta, StoryObj } from "@storybook/react-vite";
import Skeleton from "./Skeleton.tsx";

const meta = {
  title: "atoms/Skeleton",
  component: Skeleton,
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Skeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 幅と高さを指定する。 */
export const Sized: Story = { args: { width: "55%", height: "2.4rem" } };

/** カードと同じ角丸。 */
export const Card: Story = { args: { height: "14rem", radius: "card" } };
