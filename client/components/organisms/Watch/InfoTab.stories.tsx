import type { Meta, StoryObj } from "@storybook/react-vite";
import InfoTab from "./InfoTab.tsx";
import { sampleProgram } from "../../../lib/fixtures.ts";
import type { components } from "../../../lib/api/schema.d.ts";

type Program = components["schemas"]["MirakurunProgram"];

const meta = {
  title: "organisms/Watch/InfoTab",
  component: InfoTab,
  args: { program: sampleProgram },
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

export const NoProgram: Story = { args: { program: undefined } };
