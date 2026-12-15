import type { Meta, StoryObj } from "@storybook/react-vite";
import DisplaySection from "./DisplaySection.tsx";

const meta = {
  title: "organisms/Settings/DisplaySection",
  component: DisplaySection,
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    colorScheme: "auto",
    onColorSchemeChange: () => {},
  },
} satisfies Meta<typeof DisplaySection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** ダークを選んだ状態。 */
export const Dark: Story = { args: { colorScheme: "dark" } };
