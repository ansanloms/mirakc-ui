import type { Meta, StoryObj } from "@storybook/react-vite";
import NowPlaying from "./NowPlaying.tsx";
import { sampleProgram, sampleServices } from "../../../lib/fixtures.ts";

const now = sampleProgram.startAt + sampleProgram.duration * 0.4;

const meta = {
  title: "organisms/Watch/NowPlaying",
  component: NowPlaying,
  args: {
    service: sampleServices[0],
    program: sampleProgram,
    now,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "60rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NowPlaying>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 番組情報が無い局。押せない。 */
export const NoProgram: Story = { args: { program: undefined } };

/** 記号 (字幕放送など) を持つ番組。番組名の下の段に出る。 */
export const WithMarks: Story = {
  args: { program: { ...sampleProgram, name: "[新][字][デ][SS]" + sampleProgram.name } },
};

export const LongTitle: Story = {
  args: {
    program: {
      ...sampleProgram,
      name: "【字】とても長い番組名のドキュメンタリー 灯台守の一年を追う 冬の点検から春の塗り替え、そして台風の夜まで",
    },
  },
};
