import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import CommentFeed from "./CommentFeed.tsx";
import { sampleLiveComments } from "../../../lib/fixtures.ts";
import type { LiveComment } from "../../../lib/live-comment.ts";

/** 実際の取り込みと同じ上限 (先頭を捨てる)。 */
const MAX_COMMENTS = 300;

const texts = [
  "きたー",
  "wwww",
  "これは長めのコメントです。パネルの幅で折り返して二行以上になる長さにしてあります。",
  "88888888",
  "音ズレしてない？",
  "折り返しを確かめるための、少し長い文章。もう少し続けて、確実に二行目へ入るようにする。",
];

/** intervalMs ごとに 2 件ずつ足す。unmount で止める。 */
function FastFeed({ intervalMs }: { intervalMs: number }) {
  const [comments, setComments] = useState<LiveComment[]>(sampleLiveComments);

  useEffect(() => {
    let n = 0;
    const timer = setInterval(() => {
      const now = Temporal.Now.instant().epochMilliseconds;
      const added = [0, 1].map((): LiveComment => {
        n += 1;
        return {
          id: `fast-${n}`,
          name: `視聴者${n % 7}`,
          colorHue: (n * 37) % 360,
          text: `${n} ${texts[n % texts.length]}`,
          at: now,
          time: "21:00",
          me: false,
          source: "nicolive",
        };
      });
      setComments((prev) => [...prev, ...added].slice(-MAX_COMMENTS));
    }, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return <CommentFeed comments={comments} />;
}

const meta = {
  title: "organisms/Watch/CommentFeed",
  component: CommentFeed,
  args: {
    comments: sampleLiveComments,
  },
  decorators: [
    (Story) => (
      <div style={{ height: "32rem", display: "flex", flexDirection: "column" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CommentFeed>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 速い流れ。手で動かさない限り、末尾への追従が切れない。 */
export const Fast: Story = {
  render: () => <FastFeed intervalMs={200} />,
};

/** 極端に速い流れ (1 秒に 50 件)。 */
export const Burst: Story = {
  render: () => <FastFeed intervalMs={40} />,
};

/** 映像上のオーバーレイ表示 (白文字 + 影)。プレイヤーから使う。 */
export const OnVideo: Story = {
  args: {
    onVideo: true,
  },
  decorators: [
    (Story) => (
      <div
        style={{
          height: "32rem",
          display: "flex",
          flexDirection: "column",
          background: "linear-gradient(to right, #334, rgba(3, 5, 9, 0.72))",
        }}
      >
        <Story />
      </div>
    ),
  ],
};
