import Button from "../../atoms/Button.tsx";
import Card from "../../atoms/Card.tsx";
import SectionTitle from "../../atoms/SectionTitle.tsx";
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

  /** 「保存」ボタンの活性 (下書きが保存済みと違い、検証を通り、保存中でないとき)。 */
  saveEnabled: boolean;

  onChangeWebhookUrl: (url: string) => void;
  onTest: () => void;
  onSave: () => void;
};

/** Discord 送信先カード。Incoming Webhook URL と、テスト送信・保存のボタン。 */
export default function DiscordCard(props: Props) {
  return (
    <section>
      <SectionTitle>{t("notification.discord.title")}</SectionTitle>
      <Card className={styles.card}>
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
        <div className={styles.foot}>
          <Button disabled={!props.testEnabled || props.testing} onClick={props.onTest}>
            <Icon name={props.testing ? "loader-circle" : "send"} size={16} spin={props.testing} />
            {t("notification.discord.test")}
          </Button>
          <Button variant="primary" disabled={!props.saveEnabled} onClick={props.onSave}>
            {t("notification.save")}
          </Button>
        </div>
      </Card>
    </section>
  );
}
