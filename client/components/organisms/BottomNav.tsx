import { Link } from "@tanstack/react-router";
import { t } from "../../locales/i18n.ts";
import Icon from "../atoms/Icon.tsx";
import { type AppCurrent, appNavItems } from "./app-nav.ts";
import styles from "./BottomNav.module.css";

type Props = {
  /** 今いる画面。選択中の見た目にする。 */
  current: AppCurrent;
};

/** モバイルだけに出す下のナビ。項目は `AppHeader` の nav と同じ。 */
export default function BottomNav(props: Props) {
  return (
    <nav className={styles.nav} aria-label={t("nav.label")}>
      {appNavItems.map((item) => (
        <Link
          key={item.id}
          {...item.linkProps}
          className={styles.item}
          aria-current={props.current === item.id ? "page" : undefined}
        >
          <Icon name={item.icon} size={20} />
          {item.label()}
        </Link>
      ))}
    </nav>
  );
}
