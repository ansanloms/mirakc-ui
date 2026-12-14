import type { Meta, StoryObj } from "@storybook/react-vite";
import SectionTitle from "./SectionTitle.tsx";

const meta = {
  title: "atoms/SectionTitle",
  component: SectionTitle,
  args: { children: "通知先" },
} satisfies Meta<typeof SectionTitle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const H3: Story = { args: { as: "h3" } };
