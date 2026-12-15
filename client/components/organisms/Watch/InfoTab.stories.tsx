import type { Meta, StoryObj } from "@storybook/react-vite";
import InfoTab from "./InfoTab.tsx";
import { sampleProgram, sampleServices } from "../../../lib/fixtures.ts";
import type { components } from "../../../lib/api/schema.d.ts";

type Program = components["schemas"]["MirakurunProgram"];

const meta = {
  title: "organisms/Watch/InfoTab",
  component: InfoTab,
  // sampleProgram の開始時刻の 20 分後 = 放送中。
  args: {
    program: sampleProgram,
    service: sampleServices[0],
    now: sampleProgram.startAt + 20 * 60 * 1000,
  },
  decorators: [
    (Story) => (
      <div style={{ width: "39rem", height: "50rem", display: "flex", flexDirection: "column" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InfoTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 記号 (字幕放送など) を持つ番組。番組名の下の段に出る。 */
export const WithMarks: Story = {
  args: { program: { ...sampleProgram, name: "[新][字][デ][SS]" + sampleProgram.name } },
};

/** 放送前 (「放送中」のバッジが出ない)。 */
export const Upcoming: Story = {
  args: { now: sampleProgram.startAt - 60 * 60 * 1000 },
};

export const LongExtended: Story = {
  args: {
    program: {
      ...sampleProgram,
      description: "番組の内容。".repeat(30),
      extended: Object.fromEntries(
        Array.from({ length: 12 }, (_, i) => [`項目${i + 1}`, "長い詳細情報の本文。".repeat(6)]),
      ) as unknown as Program["extended"],
    },
  },
};

/** 空白の無い長い文字列 (URL など) の番組名と説明。折り返してはみ出さない。 */
export const LongUnbroken: Story = {
  args: {
    program: {
      ...sampleProgram,
      name: "https://example.com/" + "abcdefghij0123456789".repeat(5),
      description: "https://example.com/" + "klmnopqrst0123456789".repeat(5),
    },
  },
};

export const NoProgram: Story = { args: { program: undefined } };
