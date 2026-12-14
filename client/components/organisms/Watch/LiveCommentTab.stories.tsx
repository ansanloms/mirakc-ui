import type { Meta, StoryObj } from "@storybook/react-vite";
import LiveCommentTab from "./LiveCommentTab.tsx";
import { sampleLiveComments } from "../../../lib/fixtures.ts";
import { withRouter } from "../../../lib/storybook.tsx";

const meta = {
  title: "organisms/Watch/LiveCommentTab",
  component: LiveCommentTab,
  args: {
    status: "connected",
    sources: ["ニコ生", "NX-Jikkyo"],
    comments: sampleLiveComments,
    onReconnect: () => {},
    settingsLinkProps: { to: "/settings" },
  },
  decorators: [
    withRouter,
    (Story) => (
      <div style={{ height: "40rem", display: "flex", flexDirection: "column" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LiveCommentTab>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 接続中で、コメントが届いている。 */
export const Connected: Story = {};

/** この局に取得元の対応が無い。設定への案内だけを出す。 */
export const Unconfigured: Story = {
  args: { status: "unconfigured", sources: [], comments: [] },
};

/** つなぎ始め。取得元はまだ分からない。 */
export const Connecting: Story = {
  args: { status: "connecting", sources: [], comments: [] },
};

/** 切れて再接続している。届いているコメントは残し、「最新へ」は出さない。 */
export const Disconnected: Story = {
  args: { status: "disconnected" },
};

/** 接続しているが、コメントがまだ無い。 */
export const Empty: Story = {
  args: { comments: [] },
};

/** 局を選んでいない。題だけを出す。 */
export const Idle: Story = {
  args: { status: "idle", sources: [], comments: [] },
};

/** server がエラーを返し、ブラウザが再接続しない。「再接続」で張り直す。 */
export const Failed: Story = {
  args: { status: "failed" },
};
