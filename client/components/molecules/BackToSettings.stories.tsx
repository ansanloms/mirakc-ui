import type { Meta, StoryObj } from "@storybook/react-vite";
import { withRouter } from "../../lib/storybook.tsx";
import BackToSettings from "./BackToSettings.tsx";

const meta = {
  title: "molecules/BackToSettings",
  component: BackToSettings,
  decorators: [withRouter],
} satisfies Meta<typeof BackToSettings>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
