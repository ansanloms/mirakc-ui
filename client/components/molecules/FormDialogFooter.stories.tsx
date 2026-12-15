import type { Meta, StoryObj } from "@storybook/react-vite";
import FormDialogFooter from "./FormDialogFooter.tsx";

const meta = {
  title: "molecules/FormDialogFooter",
  component: FormDialogFooter,
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 400, display: "flex" }}>
        <Story />
      </div>
    ),
  ],
  args: { cancelLabel: "取り消し", saveLabel: "保存", onCancel: () => {} },
} satisfies Meta<typeof FormDialogFooter>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SaveDisabled: Story = { args: { saveDisabled: true } };

export const WithError: Story = { args: { error: "保存できなかった。もう一度試せ。" } };
