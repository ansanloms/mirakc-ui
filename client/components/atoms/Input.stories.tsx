import type { Meta, StoryObj } from "@storybook/react-vite";
import Input from "./Input.tsx";

const meta = {
  title: "atoms/Input",
  component: Input,
  args: { "aria-label": "キーワード", placeholder: "番組名" },
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = { args: { defaultValue: "ニュース" } };
export const Invalid: Story = { args: { invalid: true, defaultValue: "not a url" } };
export const Mono: Story = { args: { mono: true, defaultValue: "jk1" } };
export const Disabled: Story = { args: { disabled: true, defaultValue: "ニュース" } };
export const Date: Story = { args: { type: "date", defaultValue: "2026-12-15" } };
