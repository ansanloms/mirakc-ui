import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import * as v from "valibot";
import {
  DISCORD_WEBHOOK_URL_INVALID_MESSAGE,
  DISCORD_WEBHOOK_URL_REQUIRED_MESSAGE,
  isValidDiscordWebhookUrl,
  requestPutNotificationSettingsSchema,
} from "../../../../server/lib/schemas/notification-settings.ts";
import type { NotificationEventKey } from "../../../../server/lib/notification-settings.ts";
import type { NotificationSettings } from "../../../lib/api/notification-settings.ts";
import SectionTitle from "../../atoms/SectionTitle.tsx";
import DiscordCard from "../Notification/DiscordCard.tsx";
import EventToggles from "../Notification/EventToggles.tsx";
import type { ShowToast } from "../../../hooks/use-toast.ts";
import { t } from "../../../locales/i18n.ts";
import styles from "./NotificationSection.module.css";

export type NotificationSectionProps = {
  /** 保存済みの設定。URL の下書きの初期値と、「保存」の判定の基準。 */
  settings: NotificationSettings;

  /** 保存処理中。 */
  saving: boolean;

  /** テスト送信中。 */
  testing: boolean;

  /** 設定を保存する (全上書き)。失敗は reject。 */
  onSave: (settings: NotificationSettings) => Promise<void>;

  /** 下書きの webhookUrl で Discord へテスト通知を送る。失敗は reject。 */
  onTestDiscord: (target: { webhookUrl: string }) => Promise<void>;

  /** 保存・テスト送信の結果をトーストで出す。 */
  onToast: ShowToast;
};

/**
 * 設定の「通知」の節。Webhook URL は下書きを持ち、「保存」で反映する。イベントの
 * スイッチは下書きを持たず、切り替えた時点で保存済みの設定のそのイベントだけを変えて
 * 保存する (URL の下書きは送らない)。保存中のスイッチは、成功して取得し直した値で切り替わる。
 */
export default function NotificationSection(props: NotificationSectionProps) {
  const show = props.onToast;
  const { settings } = props;
  // スイッチの保存の送信中。mutation の isPending (saving) は URL の保存と共有で、
  // どちらの保存かは分からないので、スイッチの分だけここで持つ。
  const [toggling, setToggling] = useState(false);

  const form = useForm({
    defaultValues: { discordWebhookUrl: settings.discordWebhookUrl },
    onSubmit: ({ value }) => {
      props
        .onSave({ ...settings, discordWebhookUrl: value.discordWebhookUrl.trim() })
        .then(() => show(t("notification.toast.saved"), "success"))
        .catch(() => show(t("notification.toast.saveFailed"), "error"));
    },
  });

  const toggle = (key: NotificationEventKey) => {
    const next = !settings[key];
    setToggling(true);
    props
      .onSave({ ...settings, [key]: next })
      .then(() => show(t(next ? "common.toast.enabled" : "common.toast.disabled"), "success"))
      .catch(() => show(t("common.toast.toggleFailed"), "error"))
      .finally(() => setToggling(false));
  };

  const runTest = (sent: Promise<void>) => {
    sent
      .then(() => show(t("notification.toast.testSent"), "success"))
      .catch(() => show(t("notification.toast.testFailed"), "error"));
  };

  return (
    <section className={styles.section}>
      <SectionTitle>{t("notification.title")}</SectionTitle>
      <form.Subscribe selector={(s) => s.values.discordWebhookUrl}>
        {(draft) => {
          const discordUrl = draft.trim();
          // 保存で送る値。イベントは保存済みのまま、URL だけ下書きに替える。
          const result = v.safeParse(requestPutNotificationSettingsSchema, {
            ...settings,
            discordWebhookUrl: discordUrl,
          });
          const urlIssues = (result.issues ?? []).filter(
            (issue) => v.getDotPath(issue) === "discordWebhookUrl",
          );
          const discordInvalid = urlIssues.some(
            (issue) => issue.message === DISCORD_WEBHOOK_URL_INVALID_MESSAGE,
          );
          // イベントが有効なのに Webhook URL が空。
          const noDestination = urlIssues.some(
            (issue) => issue.message === DISCORD_WEBHOOK_URL_REQUIRED_MESSAGE,
          );
          const dirty = discordUrl !== settings.discordWebhookUrl;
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
                webhookUrl={draft}
                urlError={discordError}
                testEnabled={isValidDiscordWebhookUrl(discordUrl)}
                testing={props.testing}
                saveEnabled={dirty && result.success && !props.saving && !toggling}
                onChangeWebhookUrl={(value) => form.setFieldValue("discordWebhookUrl", value)}
                onTest={() => runTest(props.onTestDiscord({ webhookUrl: discordUrl }))}
                onSave={() => form.handleSubmit()}
              />

              <EventToggles
                values={settings}
                urlMissing={settings.discordWebhookUrl === ""}
                disabled={props.saving || toggling}
                onToggle={toggle}
              />
            </div>
          );
        }}
      </form.Subscribe>
    </section>
  );
}
