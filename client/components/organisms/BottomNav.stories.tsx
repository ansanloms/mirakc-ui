import type { Meta, StoryObj } from "@storybook/react-vite";
import { withRouter } from "../../lib/storybook.tsx";
import BottomNav from "./BottomNav.tsx";

const meta = {
  title: "organisms/BottomNav",
  component: BottomNav,
  parameters: { layout: "fullscreen" },
  decorators: [withRouter],
  args: {
    current: "program",
  },
} satisfies Meta<typeof BottomNav>;

export default meta;

type Story = StoryObj<typeof meta>;

/** モバイル (幅 640px 以下) だけに出る。 */
export const Program: Story = {};

export const Watch: Story = { args: { current: "watch" } };

export const Recordings: Story = { args: { current: "recordings" } };

/** 設定の配下。下のナビには設定の入口が無いので、どの項目も選択中にならない。 */
export const Settings: Story = { args: { current: "settings" } };
