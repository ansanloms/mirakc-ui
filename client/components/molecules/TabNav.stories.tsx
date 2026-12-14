import type { Meta, StoryObj } from "@storybook/react-vite";
import { withRouter } from "../../lib/storybook.tsx";
import TabNav from "./TabNav.tsx";

const meta = {
  title: "molecules/TabNav",
  component: TabNav,
  decorators: [
    withRouter,
    (Story) => (
      <div style={{ padding: 24 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    label: "録画",
    items: [
      { id: "schedules", label: "予約", linkProps: { to: "/recordings" } },
      { id: "keywords", label: "キーワード録画", linkProps: { to: "/recordings/keywords" } },
    ],
    current: "schedules",
  },
} satisfies Meta<typeof TabNav>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 先頭の項目が選択中。 */
export const Default: Story = {};

/** 2 つ目の項目が選択中。 */
export const Second: Story = { args: { current: "keywords" } };
