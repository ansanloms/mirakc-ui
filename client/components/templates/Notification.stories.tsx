import type { Meta, StoryObj } from "@storybook/react-vite";
import Notification from "./Notification.tsx";
import { DEFAULT_NOTIFICATION_SETTINGS } from "../../../server/lib/notification-settings.ts";
import { withContentFrame, withRouter } from "../../lib/storybook.tsx";

const meta = {
  title: "templates/Notification",
  component: Notification,
  parameters: { layout: "fullscreen" },
  decorators: [withContentFrame, withRouter],
  args: {
    status: "ready",
    onRetry: () => {},
    settings: {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      discordWebhookUrl: "https://discord.com/api/webhooks/123456789012345678/abcdef",
      onSchedule: true,
      onStart: true,
      onEnd: true,
      onFail: true,
    },
    saving: false,
    testing: false,
    onSave: () => Promise.resolve(),
    onTestDiscord: () => Promise.resolve(),
  },
} satisfies Meta<typeof Notification>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 未設定 (既定値)。 */
export const Empty: Story = {
  args: { settings: DEFAULT_NOTIFICATION_SETTINGS },
};

/** 設定の読み込み中。見出しは出し、入力欄が骨組みになる。 */
export const Loading: Story = { args: { status: "loading", settings: undefined } };

/** 取得の失敗。入力欄は出さず「再試行」を出す。 */
export const Error: Story = { args: { status: "error", settings: undefined } };

/** 保存中。 */
export const Saving: Story = { args: { saving: true } };

/** テスト送信中。 */
export const Testing: Story = { args: { testing: true } };
