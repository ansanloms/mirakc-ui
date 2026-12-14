import type { Meta, StoryObj } from "@storybook/react-vite";
import ConfirmDialog from "./ConfirmDialog.tsx";

const meta = {
  title: "molecules/ConfirmDialog",
  component: ConfirmDialog,
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    title: "「ニュース」を削除しますか？",
    children: "登録済みの予約は取り消されません。",
    confirmLabel: "削除",
    cancelLabel: "キャンセル",
    onConfirm: () => {},
    onCancel: () => {},
  },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 通常の確認。確定は主操作の色。 */
export const Default: Story = {};

/** 削除など、取り消せない操作。 */
export const Danger: Story = { args: { danger: true } };

/** 説明が無い。 */
export const NoDescription: Story = { args: { danger: true, children: undefined } };

/** 確定を押した後の待ち。両方のボタンが無効になる。 */
export const Pending: Story = { args: { danger: true, pending: true } };
