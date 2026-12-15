import { useForm } from "@tanstack/react-form";
import * as v from "valibot";
import {
  DISCORD_WEBHOOK_URL_INVALID_MESSAGE,
  DISCORD_WEBHOOK_URL_REQUIRED_MESSAGE,
  isValidDiscordWebhookUrl,
  NOTIFICATION_EVENT_KEYS,
  requestPutNotificationSettingsSchema,
} from "../../../../server/lib/schemas/notification-settings.ts";
import type { NotificationSettings } from "../../../lib/api/notification-settings.ts";
import SectionTitle from "../../atoms/SectionTitle.tsx";
import DiscordCard from "../Notification/DiscordCard.tsx";
import EventToggles from "../Notification/EventToggles.tsx";
import SaveBar from "../Notification/SaveBar.tsx";
import type { OnToast } from "./toast.ts";
import { t } from "../../../locales/i18n.ts";
import styles from "./NotificationSection.module.css";

export type NotificationSectionProps = {
  /** 保存済みの設定。draft の初期値と dirty 判定の基準。 */
  settings: NotificationSettings;

  /** 保存処理中。 */
  saving: boolean;

  /** テスト送信中。 */
  testing: boolean;

  /** 設定を保存する。失敗は reject。 */
  onSave: (settings: NotificationSettings) => Promise<void>;

  /** draft の webhookUrl で Discord へテスト通知を送る。失敗は reject。 */
  onTestDiscord: (target: { webhookUrl: string }) => Promise<void>;

  /** 保存・テスト送信の結果をトーストで出す。 */
  onToast: OnToast;
};

/**
 * 設定の「通知」の節。Discord カード + 通知イベント + 保存バー。
 * フォーム状態は @tanstack/react-form の useForm に集約し、保存済み設定
 * (props.settings) を defaultValues にする。dirty は現在値と props.settings
 * の比較で導出するため、保存成功で props.settings が更新されれば dirty は
 * 自然に消える。URL エラーは「一度でも変更したか (dirty)」を解禁条件にする。
 */
export default function NotificationSection(props: NotificationSectionProps) {
  const show = props.onToast;

  const form = useForm({
    defaultValues: props.settings,
    onSubmit: ({ value }) => {
      props
        .onSave({
          ...value,
          discordWebhookUrl: value.discordWebhookUrl.trim(),
        })
        .then(() => show(t("notification.toast.saved"), "success"))
        .catch(() => show(t("notification.toast.saveFailed"), "error"));
    },
  });

  const runTest = (sent: Promise<void>) => {
    sent
      .then(() => show(t("notification.toast.testSent"), "success"))
      .catch(() => show(t("notification.toast.testFailed"), "error"));
  };

  return (
    <section className={styles.section}>
      <SectionTitle>{t("notification.title")}</SectionTitle>
      <form.Subscribe selector={(s) => s.values}>
        {(values) => {
          const discordUrl = values.discordWebhookUrl.trim();
          const result = v.safeParse(requestPutNotificationSettingsSchema, values);
          const urlIssues = (result.issues ?? []).filter(
            (issue) => v.getDotPath(issue) === "discordWebhookUrl",
          );
          const discordInvalid = urlIssues.some(
            (issue) => issue.message === DISCORD_WEBHOOK_URL_INVALID_MESSAGE,
          );
          // イベント有効なのに Webhook URL が空。
          const noDestination = urlIssues.some(
            (issue) => issue.message === DISCORD_WEBHOOK_URL_REQUIRED_MESSAGE,
          );
          const dirty = (["discordWebhookUrl", ...NOTIFICATION_EVENT_KEYS] as const).some(
            (key) => values[key] !== props.settings[key],
          );
          const discordError = !dirty
            ? undefined
            : discordInvalid
              ? ("invalid" as const)
              : noDestination
                ? ("required" as const)
                : undefined;

          return (
            <div className={styles.body}>
              <DiscordCard
                webhookUrl={values.discordWebhookUrl}
                urlError={discordError}
                testEnabled={isValidDiscordWebhookUrl(discordUrl)}
                testing={props.testing}
                onChangeWebhookUrl={(value) => form.setFieldValue("discordWebhookUrl", value)}
                onTest={() =>
                  runTest(
                    props.onTestDiscord({
                      webhookUrl: values.discordWebhookUrl.trim(),
                    }),
                  )
                }
              />

              <EventToggles
                values={values}
                onToggle={(key) => form.setFieldValue(key, !values[key])}
              />

              <SaveBar
                dirty={dirty}
                saving={props.saving}
                disabled={!result.success}
                onSave={() => form.handleSubmit()}
              />
            </div>
          );
        }}
      </form.Subscribe>
    </section>
  );
}
