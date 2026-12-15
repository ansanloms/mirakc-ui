import type { Meta, StoryObj } from "@storybook/react-vite";
import { sampleServices } from "../../lib/fixtures.ts";
import ProgramMeta from "./ProgramMeta.tsx";

const meta = {
  title: "molecules/ProgramMeta",
  component: ProgramMeta,
  args: { service: sampleServices[0], children: "12:00 – 12:30" },
} satisfies Meta<typeof ProgramMeta>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 局が分からないとき。時刻だけ出す。 */
export const WithoutService: Story = { args: { service: undefined } };

/** 狭い幅。時刻が次の行へ折り返す。 */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 160 }}>
        <Story />
      </div>
    ),
  ],
};
