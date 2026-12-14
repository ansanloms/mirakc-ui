import { userEvent, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import NotificationSection from "./NotificationSection.tsx";
import { t } from "../../../locales/i18n.ts";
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

/** URL が未保存 (既定値)。スイッチは無効で、注記を出す。 */
export const Empty: Story = {
  args: { settings: DEFAULT_NOTIFICATION_SETTINGS },
};

/** URL の下書きが保存済みと違う。「保存」が押せる。 */
export const UrlDraft: Story = {
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByPlaceholderText(
      t("notification.discord.urlPlaceholder"),
    );
    await userEvent.clear(input);
    await userEvent.type(input, "https://discord.com/api/webhooks/987654321098765432/zyxwvu");
  },
};

/** スイッチの保存中。スイッチは操作できず、「保存」も押せない。 */
export const Saving: Story = { args: { saving: true } };

/** テスト送信中。 */
export const Testing: Story = { args: { testing: true } };
