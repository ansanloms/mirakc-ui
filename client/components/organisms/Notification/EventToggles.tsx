import {
  NOTIFICATION_EVENT_KEYS,
  type NotificationEventKey,
} from "../../../../server/lib/notification-settings.ts";
import type { NotificationSettings } from "../../../lib/api/notification-settings.ts";
import SectionTitle from "../../atoms/SectionTitle.tsx";
import ToggleSwitch from "../../atoms/ToggleSwitch.tsx";
import List from "../../molecules/List.tsx";
import ListRow from "../../molecules/ListRow.tsx";
import { t } from "../../../locales/i18n.ts";
import styles from "./EventToggles.module.css";

type Props = {
  /** 各イベントの ON/OFF。NotificationSettings のトグル部分。 */
  values: Pick<NotificationSettings, NotificationEventKey>;

  /** イベントの ON/OFF を切り替える。 */
  onToggle: (key: NotificationEventKey) => void;
};

/**
 * 通知するイベント (録画イベント) の一覧。録画登録・開始・終了・失敗・削除の
 * トグル行を NOTIFICATION_EVENT_KEYS の順で描画する。
 */
export default function EventToggles(props: Props) {
  const anyEnabled = NOTIFICATION_EVENT_KEYS.some((key) => props.values[key]);

  return (
    <section>
      <SectionTitle>{t("notification.events.title")}</SectionTitle>

      <List className={styles.list}>
        {NOTIFICATION_EVENT_KEYS.map((key) => (
          <ListRow
            key={key}
            title={t(`notification.events.items.${key}.label`)}
            caption={t(`notification.events.items.${key}.description`)}
            trailing={
              <ToggleSwitch
                checked={props.values[key]}
                label={t(`notification.events.items.${key}.label`)}
                className={styles.switch}
                onToggle={() => props.onToggle(key)}
              />
            }
          />
        ))}
      </List>

      {!anyEnabled && <p className={styles.hint}>{t("notification.events.none")}</p>}
    </section>
  );
}
