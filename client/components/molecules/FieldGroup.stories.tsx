import type { Meta, StoryObj } from "@storybook/react-vite";
import Button from "../atoms/Button.tsx";
import Chip from "../atoms/Chip.tsx";
import FieldGroup from "./FieldGroup.tsx";

const meta = {
  title: "molecules/FieldGroup",
  component: FieldGroup,
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 400 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FieldGroup>;

export default meta;

type Story = StoryObj<typeof FieldGroup>;

const chips = (
  <div style={{ display: "flex", gap: 8 }}>
    <Chip selected>ニュース</Chip>
    <Chip selected={false}>スポーツ</Chip>
  </div>
);

export const Default: Story = {
  args: { label: "ジャンル", children: chips },
};

export const Bar: Story = {
  args: {
    label: "ジャンル",
    bar: true,
    action: (
      <Button variant="quiet" size="sm">
        解除
      </Button>
    ),
    hint: "選んだジャンルのどれかに当てはまる番組が対象になる。",
    children: chips,
  },
};

export const BarWithoutAction: Story = {
  args: { label: "ジャンル", bar: true, hint: "補足の文。", children: chips },
};
