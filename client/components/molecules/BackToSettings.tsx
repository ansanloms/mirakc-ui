import { Link } from "@tanstack/react-router";
import { t } from "../../locales/i18n.ts";
import Icon from "../atoms/Icon.tsx";
import { buttonClassName } from "../atoms/buttonClassName.ts";
import styles from "./BackToSettings.module.css";

/** 設定の各ページの見出しの上に置く、設定 (/settings) へ戻るリンク。下に余白を持つ。 */
export default function BackToSettings() {
  return (
    <div className={styles.back}>
      <Link to="/settings" className={buttonClassName({ variant: "quiet", size: "sm" })}>
        <Icon name="chevron-left" size={16} />
        {t("settings.title")}
      </Link>
    </div>
  );
}
