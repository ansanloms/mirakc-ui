import type { Meta, StoryObj } from "@storybook/react-vite";
import Toast from "./Toast.tsx";

const meta = {
  title: "molecules/Toast",
  component: Toast,
  parameters: { layout: "fullscreen" },
  args: {
    message: "通知設定を保存しました",
    variant: "success",
  },
} satisfies Meta<typeof Toast>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Success: Story = {};

export const Error: Story = {
  args: { message: "テスト通知の送信に失敗しました", variant: "error" },
};

/** 操作ボタンつき。 */
export const WithAction: Story = {
  args: {
    message: "テスト通知の送信に失敗しました",
    variant: "error",
    action: { label: "再試行", onClick: () => {} },
  },
};

/** 長い文は折り返し、画面の幅からはみ出さない。 */
export const LongMessage: Story = {
  args: {
    message:
      "通知設定を保存できませんでした。mirakc-ui のサーバに接続できているか、Discord の Webhook URL が正しいかを確かめて、もう一度お試しください。",
    variant: "error",
    action: { label: "再試行", onClick: () => {} },
  },
};
