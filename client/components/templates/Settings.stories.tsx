import type { ComponentProps } from "react";
import { userEvent, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import Settings from "./Settings.tsx";
import MappingFormModal from "../organisms/LiveComment/MappingFormModal.tsx";
import { DEFAULT_NOTIFICATION_SETTINGS } from "../../../server/lib/notification-settings.ts";
import { sampleChannelGroups } from "../../lib/fixtures.ts";
import { withContentFrame } from "../../lib/storybook.tsx";
import { t } from "../../locales/i18n.ts";

type Props = ComponentProps<typeof Settings>;

const notificationReady: Extract<Props["notification"], { status: "ready" }> = {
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
};

const liveCommentReady: Extract<Props["liveComment"], { status: "ready" }> = {
  status: "ready",
  onRetry: () => {},
  mappings: [
    {
      id: "a",
      channel: "27",
      assignments: [
        { source: "nicolive", channelId: "ch2646436" },
        { source: "nx-jikkyo", channelId: "jk1" },
      ],
      enabled: true,
      createdAt: 0,
    },
    {
      id: "b",
      channel: "26",
      assignments: [{ source: "nx-jikkyo", channelId: "jk2" }],
      enabled: false,
      createdAt: 0,
    },
  ],
  channels: sampleChannelGroups,
  regions: [{ id: "kanto", label: "関東" }],
  onApplyDefaults: () => Promise.resolve({ added: 2, failed: false }),
  onAdd: () => {},
  onEdit: () => {},
  onToggle: () => Promise.resolve(),
  onRemove: () => Promise.resolve(),
};

const meta = {
  title: "templates/Settings",
  component: Settings,
  parameters: { layout: "fullscreen" },
  decorators: [withContentFrame],
  args: {
    display: {
      colorScheme: "auto",
      onColorSchemeChange: () => {},
    },
    notification: notificationReady,
    liveComment: liveCommentReady,
  },
} satisfies Meta<typeof Settings>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** ダークを選んだ状態。 */
export const Dark: Story = {
  args: {
    display: { colorScheme: "dark", onColorSchemeChange: () => {} },
  },
};

/** 実況コメントの対応が無い空状態。 */
export const LiveCommentEmpty: Story = {
  args: { liveComment: { ...liveCommentReady, mappings: [] } },
};

/** 両方読み込み中。テーマの切り替えは出し、通知と実況コメントは見出しだけ出して中身を骨組みにする。 */
export const Loading: Story = {
  args: {
    notification: { status: "loading", onRetry: () => {} },
    liveComment: { status: "loading", onRetry: () => {} },
  },
};

/** 通知だけ読み込み中。mirakc の応答待ちと違い、実況コメントは出ている。 */
export const NotificationLoading: Story = {
  args: { notification: { status: "loading", onRetry: () => {} } },
};

/** 実況コメントだけ取得に失敗。通知は出て操作できる。 */
export const LiveCommentError: Story = {
  args: { liveComment: { status: "error", onRetry: () => {} } },
};

/** 両方の取得に失敗。節ごとに見出しとエラーの表示 (再試行) を出す。 */
export const Error: Story = {
  args: {
    notification: { status: "error", onRetry: () => {} },
    liveComment: { status: "error", onRetry: () => {} },
  },
};

/** 対応の追加のダイアログ (子ルートの Outlet) を開いた状態。 */
export const DialogOpen: Story = {
  args: {
    children: (
      <MappingFormModal
        open
        channels={sampleChannelGroups}
        busy={false}
        onSave={() => {}}
        onClose={() => {}}
      />
    ),
  },
};

/** 通知の URL を書き換えて、未保存の変更がある状態。 */
export const NotificationDirty: Story = {
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByPlaceholderText(
      t("notification.discord.urlPlaceholder"),
    );
    await userEvent.clear(input);
    await userEvent.type(input, "https://discord.com/api/webhooks/987654321098765432/zyxwvu");
  },
};
