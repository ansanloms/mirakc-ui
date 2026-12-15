import type { Meta, StoryObj } from "@storybook/react-vite";
import ProgramDetailBody from "./DetailBody.tsx";
import Button from "../../atoms/Button.tsx";
import { sampleProgram, sampleServices } from "../../../lib/fixtures.ts";
import type { components } from "../../../lib/api/schema.d.ts";

type Program = components["schemas"]["MirakurunProgram"];

const meta = {
  title: "molecules/Program/DetailBody",
  component: ProgramDetailBody,
  args: {
    program: {
      ...sampleProgram,
      description: "番組の内容。",
      extended: { 出演者: "山田太郎", 原作: "鈴木花子" },
    } as unknown as Program,
    service: sampleServices[0],
  },
  // パネルの本体と同じ縦並び (間隔 16px) で見せる。
  decorators: [
    (Story) => (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "1.6rem",
          width: "39rem",
          padding: "1.6rem",
          background: "var(--color-surface)",
        }}
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProgramDetailBody>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 記号 (字幕放送など) を持つ番組。番組名の下の段に出る。 */
export const WithMarks: Story = {
  args: {
    program: {
      ...sampleProgram,
      name: "[新][字][デ][SS]" + sampleProgram.name,
    },
  },
};

export const NoService: Story = { args: { service: undefined } };

export const Airing: Story = { args: { airing: true } };

/** 頭にジャンルのチップを出す。 */
export const WithGenre: Story = { args: { genre: true } };

export const WithActions: Story = {
  args: { actions: <Button>操作</Button> },
};

export const NoDescriptionNoExtended: Story = {
  args: { program: { ...sampleProgram, description: undefined, extended: {} } as Program },
};

/** 3 行に折り返す長い番組名。行末の空きと最後の行の短さを見る。 */
export const LongTitle: Story = {
  args: {
    program: {
      ...sampleProgram,
      name: "ｅｖｅｒｙ．　大臣への報告は「格闘技イベント」…陸自隊員死亡▽大型犬かみ大けが",
    },
  },
};
