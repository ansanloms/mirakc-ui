import type { Meta, StoryObj } from "@storybook/react-vite";
import Select from "./Select.tsx";

const meta = {
  title: "atoms/Select",
  component: Select,
  args: {
    "aria-label": "取得元",
    children: (
      <>
        <option value="nicolive">ニコニコ生放送</option>
        <option value="nxjikkyo">NX-Jikkyo</option>
      </>
    ),
  },
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Invalid: Story = { args: { invalid: true } };
export const Disabled: Story = { args: { disabled: true } };
