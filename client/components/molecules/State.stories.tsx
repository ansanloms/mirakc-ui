import type { Meta, StoryObj } from "@storybook/react-vite";
import Button from "../atoms/Button.tsx";
import State from "./State.tsx";

const meta = {
  title: "molecules/State",
  component: State,
  args: {
    title: "キーワードが登録されていません",
    description:
      "キーワードを登録すると、番組名に一致する番組が見つかったとき自動で録画予約されます。",
  },
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof State>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

/** 取得の失敗。操作を 1 つ置く。 */
export const Error: Story = {
  args: {
    variant: "error",
    title: "キーワード録画を取得できません",
    description: "mirakc-ui のサーバに接続できているか確かめてください。",
    action: <Button icon="refresh-cw">再試行</Button>,
  },
};

/** onRetry を渡すと、再試行のボタンを出す。 */
export const ErrorWithRetry: Story = {
  args: {
    variant: "error",
    title: "キーワード録画を取得できません",
    description: "mirakc-ui のサーバに接続できているか確かめてください。",
    onRetry: () => {},
  },
};

/** 枠と地なし。親いっぱいに中央寄せする (番組表・視聴の空)。 */
export const Bare: Story = {
  args: { card: false },
  decorators: [
    (Story) => (
      <div style={{ display: "flex", height: 320, border: "1px dashed gray" }}>
        <Story />
      </div>
    ),
  ],
};

/** 題だけ。 */
export const TitleOnly: Story = {
  args: { description: undefined },
};
