import type { Meta, StoryObj } from "@storybook/react-vite";
import Comment from "./Comment.tsx";
import { sampleLiveComments } from "../../../lib/fixtures.ts";

const meta = {
  title: "molecules/Watch/Comment",
  component: Comment,
  args: { comment: sampleLiveComments[0] },
} satisfies Meta<typeof Comment>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 他人のコメント。 */
export const Default: Story = {};

/** 自分のコメント (me=true)。 */
export const Mine: Story = {
  args: { comment: sampleLiveComments[3] },
};

/** 匿名 (name 空)。実況のコメントは大半がこれ。 */
export const Anonymous: Story = {
  args: { comment: { ...sampleLiveComments[0], name: "" } },
};

/** 取得元バッジ付き (複数取得元のとき)。 */
export const WithSource: Story = {
  args: { comment: { ...sampleLiveComments[2], name: "" }, showSource: true },
};

/** 映像上のオーバーレイ表示 (取得元ラベル・名前付き)。余白・大きさ・並びはタブ側と同じで、色と影だけが映像用。背面は暗い地。 */
export const OnVideo: Story = {
  args: { comment: sampleLiveComments[2], onVideo: true, showSource: true },
  decorators: [
    (Story) => (
      <div style={{ background: "var(--color-video-bg)", padding: "1.6rem" }}>
        <Story />
      </div>
    ),
  ],
};

/** 長文。折り返しは本文領域に収まり、時刻列を巻き込まない。 */
export const LongText: Story = {
  args: {
    comment: {
      ...sampleLiveComments[0],
      name: "",
      text: "これはとても長い実況コメントの例で、コメント領域の幅を超えて複数行に折り返されるが、時刻表示の列は固定のまま崩れないことを確認するためのテキスト。",
    },
  },
};
