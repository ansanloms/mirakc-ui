import { Link } from "@tanstack/react-router";
import { t } from "../../locales/i18n.ts";
import Icon from "../atoms/Icon.tsx";
import { type AppCurrent, appNavItems } from "./app-nav.ts";
import styles from "./AppHeader.module.css";

type Props = {
  /** 今いる画面。選択中の見た目にする。 */
  current: AppCurrent;

  /** 今の画面の名前。モバイルで左に出す。 */
  title: string;
};

/**
 * 全画面に共通のヘッダ。PC・タブレットは画面への入口を並べ、モバイルは今の画面の名前を出す
 * (入口は下のナビ `BottomNav` が持つ)。設定は右端のアイコンだけの入口。
 */
export default function AppHeader(props: Props) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{props.title}</h1>
      <nav className={styles.nav} aria-label={t("nav.label")}>
        {appNavItems.map((item) => (
          <Link
            key={item.id}
            {...item.linkProps}
            className={styles.item}
            aria-current={props.current === item.id ? "page" : undefined}
          >
            <Icon name={item.icon} size={16} />
            {item.label()}
          </Link>
        ))}
      </nav>
      <Link
        to="/settings"
        className={styles.settings}
        aria-label={t("nav.settings")}
        aria-current={props.current === "settings" ? "page" : undefined}
      >
        <Icon name="settings" size={20} />
      </Link>
    </header>
  );
}
