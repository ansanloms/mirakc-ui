import type { NotificationSettings } from "../lib/notification-settings.ts";

export const notificationSettingsExample: NotificationSettings = {
  discordWebhookUrl:
    "https://discord.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyz",
  onSchedule: true,
  onStart: false,
  onEnd: true,
  onFail: true,
  onRemove: false,
};

export const testDiscordExample = {
  webhookUrl: "https://discord.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyz",
};

export const testSucceededExample = { ok: true };
