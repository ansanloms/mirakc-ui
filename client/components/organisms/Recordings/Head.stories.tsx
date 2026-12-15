import type { Meta, StoryObj } from "@storybook/react-vite";
import Button from "../../atoms/Button.tsx";
import { withRouter } from "../../../lib/storybook.tsx";
import RecordingsHead from "./Head.tsx";

const meta = {
  title: "organisms/Recordings/Head",
  component: RecordingsHead,
  decorators: [
    withRouter,
    (Story) => (
      <div style={{ padding: 24, maxWidth: 720 }}>
        <Story />
      </div>
    ),
  ],
  args: { current: "schedules" },
} satisfies Meta<typeof RecordingsHead>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 予約のタブが選択中。右端の操作は無い。 */
export const Schedules: Story = {};

/** キーワード録画のタブが選択中。右端に「追加」が出る。 */
export const Keywords: Story = {
  args: {
    current: "keywords",
    action: (
      <Button variant="primary" icon="plus">
        追加
      </Button>
    ),
  },
};
