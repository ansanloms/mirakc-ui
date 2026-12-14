import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import Chip from "./Chip.tsx";

const meta = {
  title: "atoms/Chip",
  component: Chip,
  args: { selected: false, children: "ドラマ", onClick: () => {} },
} satisfies Meta<typeof Chip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = { args: { selected: true } };

export const WithDot: Story = {
  args: { dotColor: "var(--color-genre-drama-strong)" },
};

export const Disabled: Story = { args: { disabled: true } };

/** 狭い幅では 1 行に切って省略記号を出す。 */
export const Truncated: Story = {
  args: { children: "とても長い名前のチャンネルの選択肢が入ったとき" },
  decorators: [
    (Story) => (
      <div style={{ width: 160, display: "flex" }}>
        <Story />
      </div>
    ),
  ],
};

/** 選択中と非選択を並べる。 */
export const Group: Story = {
  render: () => {
    const [on, setOn] = useState<number[]>([1]);
    return (
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {[1, 2, 3].map((n) => (
          <Chip
            key={n}
            selected={on.includes(n)}
            dotColor="var(--color-genre-news-strong)"
            onClick={() => setOn(on.includes(n) ? on.filter((x) => x !== n) : [...on, n])}
          >
            項目 {n}
          </Chip>
        ))}
      </div>
    );
  },
};
