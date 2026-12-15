import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import Button from "../atoms/Button.tsx";
import Menu from "./Menu.tsx";
import type { MenuCommonProps, MenuSingleProps } from "./Menu.tsx";

const options = [
  { value: "a", label: "12月14日(月)", caption: "今日" },
  { value: "b", label: "12月15日(火)" },
  { value: "c", label: "12月16日(水)" },
  { value: "d", label: "12月17日(木)" },
];

// ぼかしと透けが見えるよう、細かい縞と色の面を持つ背面の絵。light は白っぽい場面。
const backdrop = (light: boolean) => ({
  background: light
    ? "repeating-linear-gradient(45deg, #fff 0 24px, #e8eef7 24px 48px)"
    : "linear-gradient(135deg, #c0392b, #f1c40f 40%, #16a085 70%, #2c3e50)",
});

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
    (Story, { args, parameters }) => (
      <div
        style={{
          ...(parameters.backdrop === undefined ? {} : backdrop(parameters.backdrop === "light")),
          padding: 24,
          // 上向き・右揃えのメニューが収まるよう、親を下と右へ寄せる。
          paddingTop: args.placement === "top" ? 320 : 24,
          paddingLeft: args.align === "end" ? 264 : 24,
          minHeight: 360,
        }}
      >
        <div style={{ position: "relative", display: "inline-block" }}>
          <Button>12月15日(火)</Button>
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<MenuCommonProps & MenuSingleProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 開いている。選択中の行にチェックが付く。幅 640px 以下では下のシートと幕になる。 */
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

/** 節に分けたメニュー。親の上に、右端を揃えて出す。モバイルでは下のシートになる。 */
export const Grouped: Story = {
  args: {
    placement: "top",
    align: "end",
    label: "音声と画質",
  },
  render: ({ options: _options, value: _value, onSelect: _onSelect, ...args }) => (
    <Menu
      {...args}
      groups={[
        {
          label: "画質",
          options: [
            { value: "1080p", label: "1080p" },
            { value: "720p", label: "720p" },
            { value: "480p", label: "480p" },
          ],
          value: "720p",
          onSelect: () => {},
        },
        {
          label: "音声",
          options: [
            { value: "0", label: "主音声 (jpn)" },
            { value: "1", label: "副音声 (eng)" },
          ],
          value: "0",
          onSelect: () => {},
        },
      ]}
    />
  ),
};

/** 映像の上に浮く暗いすりガラス (幅 640px より大きい)。配色に依らず同じ見た目。背面は色と縞の絵。 */
export const Video: Story = {
  args: { tone: "video", placement: "top", align: "end", label: "音声と画質" },
  parameters: { backdrop: "color" },
  render: Grouped.render,
};

/** 白っぽい映像の上でも、文字と選択中の項目が読める。 */
export const VideoOnLight: Story = {
  ...Video,
  parameters: { backdrop: "light" },
};

/** 単一のメニューを映像の上に出す。 */
export const VideoSingle: Story = {
  args: { tone: "video" },
  parameters: { backdrop: "color" },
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
