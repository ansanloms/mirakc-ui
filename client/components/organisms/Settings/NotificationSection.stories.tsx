import type { Meta, StoryObj } from "@storybook/react-vite";
import NotificationSection from "./NotificationSection.tsx";
import { DEFAULT_NOTIFICATION_SETTINGS } from "../../../../server/lib/notification-settings.ts";

const meta = {
  title: "organisms/Settings/NotificationSection",
  component: NotificationSection,
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
  args: {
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
    onToast: () => {},
  },
} satisfies Meta<typeof NotificationSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 未設定 (既定値)。 */
export const Empty: Story = {
  args: { settings: DEFAULT_NOTIFICATION_SETTINGS },
};

/** 保存中。 */
export const Saving: Story = { args: { saving: true } };

/** テスト送信中。 */
export const Testing: Story = { args: { testing: true } };
