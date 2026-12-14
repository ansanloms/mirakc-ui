import type { Meta, StoryObj } from "@storybook/react-vite";
import LoadingTemplate from "./Loading.tsx";
import { withContentFrame } from "../../lib/storybook.tsx";

const meta = {
  title: "templates/Loading",
  component: LoadingTemplate,
  parameters: { layout: "fullscreen" },
  decorators: [withContentFrame],
} satisfies Meta<typeof LoadingTemplate>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
