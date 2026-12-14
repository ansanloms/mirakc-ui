import Icon from "../atoms/Icon.tsx";
import Segmented from "../atoms/Segmented.tsx";
import SectionTitle from "../atoms/SectionTitle.tsx";
import type { ColorScheme } from "../../lib/color-scheme.ts";
import { t } from "../../locales/i18n.ts";
import styles from "./Settings.module.css";

type Props = {
  /** キーワード自動録画の管理ページ (/settings/keywords) へ遷移する。 */
  onOpenKeywords: () => void;

  /** 通知設定 (/settings/notification) へ遷移する。 */
  onOpenNotification: () => void;

  /** 実況連携の設定 (/settings/live-comments) へ遷移する。 */
  onOpenLiveComments: () => void;

  /** 選択中の配色。 */
  colorScheme: ColorScheme;

  /** 配色を選び直す。 */
  onColorSchemeChange: (scheme: ColorScheme) => void;
};

/**
 * 設定ポータル。表示 (配色) の選択と、各設定画面へのナビゲーションカードを並べる。
 * 今後 /settings/notification (通知設定) のカードを追加していく想定。
 */
export default function Settings(props: Props) {
  return (
    <>
      <main className={styles.page}>
        <div className={styles.pageInner}>
          <div className={styles.pageHead}>
            <h2 className={styles.pageTitle}>{t("settings.title")}</h2>
            <p className={styles.pageLead}>{t("settings.lead")}</p>
          </div>

          <section className={styles.display}>
            <SectionTitle>{t("settings.display.title")}</SectionTitle>
            <div className={styles.displayRow}>
              <span className={styles.displayLabel}>{t("settings.display.theme")}</span>
              <Segmented
                label={t("settings.display.theme")}
                options={[
                  { value: "auto", label: t("settings.display.themeOptions.auto") },
                  { value: "light", label: t("settings.display.themeOptions.light") },
                  { value: "dark", label: t("settings.display.themeOptions.dark") },
                ]}
                value={props.colorScheme}
                onChange={props.onColorSchemeChange}
              />
            </div>
          </section>

          <div className={styles.grid}>
            <button type="button" className={styles.card} onClick={props.onOpenKeywords}>
              <span className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <Icon name="tag" size={20} />
                </span>
                <span className={styles.cardTitle}>{t("keyword.title")}</span>
                <span className={styles.cardArrow}>
                  <Icon name="arrow-right" size={18} />
                </span>
              </span>
              <span className={styles.cardDesc}>{t("settings.cards.keyword.description")}</span>
            </button>

            <button type="button" className={styles.card} onClick={props.onOpenNotification}>
              <span className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <Icon name="bell" size={20} />
                </span>
                <span className={styles.cardTitle}>{t("notification.title")}</span>
                <span className={styles.cardArrow}>
                  <Icon name="arrow-right" size={18} />
                </span>
              </span>
              <span className={styles.cardDesc}>
                {t("settings.cards.notification.description")}
              </span>
            </button>

            <button type="button" className={styles.card} onClick={props.onOpenLiveComments}>
              <span className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <Icon name="message-square" size={20} />
                </span>
                <span className={styles.cardTitle}>{t("liveComment.title")}</span>
                <span className={styles.cardArrow}>
                  <Icon name="arrow-right" size={18} />
                </span>
              </span>
              <span className={styles.cardDesc}>{t("settings.cards.liveComment.description")}</span>
            </button>
          </div>
        </div>
      </main>
    </>
  );
}
