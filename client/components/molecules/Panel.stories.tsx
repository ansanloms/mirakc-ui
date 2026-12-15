import type { Meta, StoryObj } from "@storybook/react-vite";
import Badge from "../atoms/Badge.tsx";
import Panel from "./Panel.tsx";

const meta = {
  title: "molecules/Panel",
  component: Panel,
  parameters: { layout: "fullscreen" },
  // パネルは親の flex の行の右の列に並ぶので、本体の代わりの要素を左に置いた枠を用意する。
  decorators: [
    (Story) => (
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          height: "60rem",
          background: "var(--color-bg)",
        }}
      >
        <div style={{ flex: "1 1 auto", minWidth: 0 }} />
        <Story />
      </div>
    ),
  ],
  args: {
    open: true,
    onClose: () => {},
    label: "詳細",
    modal: false,
    header: <Badge>ジャンル</Badge>,
    children: <p>本体の中身。</p>,
  },
} satisfies Meta<typeof Panel>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 広い画面のパネル。背後は暗くならず、操作できる。 */
export const Default: Story = {};

/** 本体が長い。頭は動かず、本体だけがスクロールする。 */
export const LongBody: Story = {
  args: {
    children: Array.from({ length: 30 }, (_, index) => <p key={index}>{index + 1} 行目の本文。</p>),
  },
};

/** 狭い画面のシート。下に付き、幕が出る。 */
export const Sheet: Story = { args: { modal: true } };

/** シートで本体が長い。 */
export const SheetLongBody: Story = {
  args: {
    modal: true,
    children: Array.from({ length: 30 }, (_, index) => <p key={index}>{index + 1} 行目の本文。</p>),
  },
};

/** 閉じている。何も描かない。 */
export const Closed: Story = { args: { open: false } };
