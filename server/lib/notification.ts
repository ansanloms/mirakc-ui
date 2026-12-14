/**
 * 通知の共有ペイロード型。通知先 (server/lib/discord.ts) はこれを受け取り、
 * 各送信先の形式に変換する。
 */
export type NotificationPayload = {
  title: string;
  message: string;

  /** Discord の embed の色 (10 進)。 */
  color?: number;
};
