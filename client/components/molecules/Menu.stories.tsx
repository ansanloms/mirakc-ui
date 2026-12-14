import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import Button from "../atoms/Button.tsx";
import Menu from "./Menu.tsx";

const options = [
  { value: "a", label: "12月14日(月)", caption: "今日" },
  { value: "b", label: "12月15日(火)" },
  { value: "c", label: "12月16日(水)" },
  { value: "d", label: "12月17日(木)" },
];

const meta = {
  title: "molecules/Menu",
  component: Menu,
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    onClose: () => {},
    label: "日付を選ぶ",
    options,
    value: "b",
    onSelect: () => {},
    anchorRef: { current: null },
  },
  decorators: [
    (Story) => (
      <div style={{ padding: 24, minHeight: 360 }}>
        <div style={{ position: "relative", display: "inline-block" }}>
          <Button>12月15日(火)</Button>
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof Menu>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 開いている。選択中の行にチェックが付く。幅 640px 未満では下のシートと幕になる。 */
export const Default: Story = {};

/** 補足の文字が無い。 */
export const NoCaption: Story = {
  args: { options: options.map(({ value, label }) => ({ value, label })) },
};

/** 項目が画面より多い。モバイルではシートの中でスクロールする。 */
export const Many: Story = {
  args: {
    options: Array.from({ length: 30 }, (_, index) => ({
      value: String(index),
      label: `項目 ${index + 1}`,
    })),
    value: "3",
  },
};

/** 閉じている。何も描かない。 */
export const Closed: Story = { args: { open: false } };

/** 押した部品で開閉し、選ぶと閉じる。 */
export const Interactive: Story = {
  render: (args) => {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState(args.value);
    const anchorRef = useRef<HTMLButtonElement>(null);
    return (
      <div style={{ position: "relative", display: "inline-block" }}>
        <Button
          ref={anchorRef}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {args.options.find((o) => o.value === value)?.label}
        </Button>
        <Menu
          {...args}
          open={open}
          value={value}
          anchorRef={anchorRef}
          onClose={() => setOpen(false)}
          onSelect={(next) => {
            setValue(next);
            setOpen(false);
          }}
        />
      </div>
    );
  },
};
