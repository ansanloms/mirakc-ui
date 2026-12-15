import type { Meta, StoryObj } from "@storybook/react-vite";
import ChannelRow from "./ChannelRow.tsx";
import { samplePrograms, sampleServices } from "../../../lib/fixtures.ts";

const service = sampleServices[0];
// samplePrograms は service ごとに 3 番組 (前/放送中/次)。先頭サービスの中央=放送中。
const program = samplePrograms[1];

const meta = {
  title: "molecules/Watch/ChannelRow",
  component: ChannelRow,
  args: {
    service,
    program,
    nextProgram: samplePrograms[2],
    progress: 0.4,
    active: false,
    onSelect: () => {},
  },
  decorators: [
    (Story) => (
      <div style={{ width: "36rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ChannelRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Active: Story = { args: { active: true } };

/** 次の番組が無い局。「次:」の行は出ない。 */
export const NoNext: Story = { args: { nextProgram: undefined } };

/** 番組情報が無い局。棒は出ない。 */
export const NoProgram: Story = {
  args: { program: undefined, nextProgram: undefined, progress: 0 },
};

/** ジャンルの無い番組。時刻だけが出る。 */
export const NoGenre: Story = { args: { program: { ...program, genres: undefined } } };

export const LongTitle: Story = {
  args: {
    program: {
      ...program,
      name: "とても長い番組名が一行に収まらないときは末尾を省略して見せる特別編成スペシャル",
    },
    nextProgram: {
      ...samplePrograms[2],
      name: "とても長い次の番組名が一行に収まらないときは末尾を省略して見せる特別編成スペシャル",
    },
  },
};
