import type { Meta, StoryObj } from "@storybook/react-vite";
import Settings from "./Settings.tsx";
import { withContentFrame } from "../../lib/storybook.tsx";

const meta = {
  title: "templates/Settings",
  component: Settings,
  parameters: { layout: "fullscreen" },
  decorators: [withContentFrame],
  args: {
    onOpenKeywords: () => {},
    onOpenNotification: () => {},
    onOpenLiveComments: () => {},
    colorScheme: "auto",
    onColorSchemeChange: () => {},
  },
} satisfies Meta<typeof Settings>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** ダークを選んだ状態。 */
export const Dark: Story = { args: { colorScheme: "dark" } };
