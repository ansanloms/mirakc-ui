import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import Segmented from "./Segmented.tsx";

type Kind = "gr" | "bs" | "cs";

const options: { value: Kind; label: string }[] = [
  { value: "gr", label: "地上波" },
  { value: "bs", label: "BS" },
  { value: "cs", label: "CS" },
];

const meta = {
  title: "atoms/Segmented",
  component: Segmented<Kind>,
  args: {
    label: "放送の種類",
    options,
    value: "gr",
    onChange: () => {},
  },
} satisfies Meta<typeof Segmented<Kind>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 親の幅いっぱいに広げて等分する。 */
export const Block: Story = { args: { block: true } };

export const Second: Story = { args: { value: "bs" } };

/** 実際に切り替えられるインタラクティブ版。 */
export const Interactive: Story = {
  render: (args) => {
    const [value, setValue] = useState<Kind>(args.value);
    return <Segmented {...args} value={value} onChange={setValue} />;
  },
};
