import Button from "../../atoms/Button.tsx";
import Icon from "../../atoms/Icon.tsx";
import Input from "../../atoms/Input.tsx";
import Field from "../../molecules/Field.tsx";
import { t } from "../../../locales/i18n.ts";
import styles from "./DiscordCard.module.css";

type Props = {
  /** Discord の Incoming Webhook URL。 */
  webhookUrl: string;

  /** URL のエラー種別。undefined ならヒントを表示する。 */
  urlError?: "invalid" | "required";

  /** テスト送信ボタンの活性 (Webhook URL が有効な形式のとき)。 */
  testEnabled: boolean;

  /** テスト送信中。 */
  testing: boolean;

  onChangeWebhookUrl: (url: string) => void;
  onTest: () => void;
};

/** Discord 送信先カード。Incoming Webhook URL とテスト送信。 */
export default function DiscordCard(props: Props) {
  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <span className={styles.headIcon}>
          <Icon name="message-square" size={20} />
        </span>
        <div>
          <h2 className={styles.title}>{t("notification.discord.title")}</h2>
          <p className={styles.description}>{t("notification.discord.description")}</p>
        </div>
      </div>

      <div className={styles.body}>
        <Field
          label={t("notification.discord.url")}
          hint={t("notification.discord.urlHint")}
          error={
            props.urlError === "invalid"
              ? t("notification.discord.urlInvalid")
              : props.urlError === "required"
                ? t("notification.discord.urlRequired")
                : undefined
          }
        >
          {(control) => (
            <Input
              {...control}
              mono
              type="text"
              value={props.webhookUrl}
              placeholder={t("notification.discord.urlPlaceholder")}
              spellCheck={false}
              autoComplete="off"
              onChange={(event) => props.onChangeWebhookUrl(event.target.value)}
            />
          )}
        </Field>
      </div>

      <div className={styles.foot}>
        <Button disabled={!props.testEnabled || props.testing} onClick={props.onTest}>
          <Icon name={props.testing ? "loader-circle" : "send"} size={16} spin={props.testing} />
          {t("notification.discord.test")}
        </Button>
      </div>
    </section>
  );
}
