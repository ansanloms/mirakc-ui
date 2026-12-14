import {
  NOTIFICATION_EVENT_KEYS,
  type NotificationEventKey,
} from "../../../../server/lib/notification-settings.ts";
import type { NotificationSettings } from "../../../lib/api/notification-settings.ts";
import Icon from "../../atoms/Icon.tsx";
import type { IconName } from "../../../assets/images/icons/index.ts";
import ToggleSwitch from "../../atoms/ToggleSwitch.tsx";
import { t } from "../../../locales/i18n.ts";
import styles from "./EventToggles.module.css";

type Props = {
  /** 各イベントの ON/OFF。NotificationSettings のトグル部分。 */
  values: Pick<NotificationSettings, NotificationEventKey>;

  /** イベントの ON/OFF を切り替える。 */
  onToggle: (key: NotificationEventKey) => void;
};

// アイコン・配色はメタデータなので code 側に置く (表示文言は locales)。
const EVENT_ROWS: Record<NotificationEventKey, { icon: IconName; tone: string }> = {
  onSchedule: { icon: "calendar-check", tone: "schedule" },
  onStart: { icon: "circle-dot", tone: "start" },
  onEnd: { icon: "check", tone: "end" },
  onFail: { icon: "circle-alert", tone: "fail" },
  onRemove: { icon: "calendar-x", tone: "remove" },
};

/**
 * 通知先 (録画イベント) のカード。録画登録・開始・終了・失敗・削除の
 * トグル行を NOTIFICATION_EVENT_KEYS の順で描画する。
 */
export default function EventToggles(props: Props) {
  const anyEnabled = NOTIFICATION_EVENT_KEYS.some((key) => props.values[key]);

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <span className={styles.headIcon}>
          <Icon name="bell" size={20} />
        </span>
        <div>
          <h2 className={styles.title}>{t("notification.events.title")}</h2>
          <p className={styles.description}>{t("notification.events.description")}</p>
        </div>
      </div>

      <div className={styles.body}>
        {NOTIFICATION_EVENT_KEYS.map((key) => (
          <div key={key} className={styles.row}>
            <span className={`${styles.rowIcon} ${styles[EVENT_ROWS[key].tone]}`}>
              <Icon name={EVENT_ROWS[key].icon} size={14} />
            </span>
            <span className={styles.rowText}>
              <span className={styles.rowName}>{t(`notification.events.items.${key}.label`)}</span>
              <span className={styles.rowDescription}>
                {t(`notification.events.items.${key}.description`)}
              </span>
            </span>
            <ToggleSwitch
              checked={props.values[key]}
              label={t(`notification.events.items.${key}.label`)}
              onToggle={() => props.onToggle(key)}
            />
          </div>
        ))}

        {!anyEnabled && <p className={styles.hint}>{t("notification.events.none")}</p>}
      </div>
    </section>
  );
}
