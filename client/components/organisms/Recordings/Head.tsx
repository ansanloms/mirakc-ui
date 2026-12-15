import type { ReactNode } from "react";
import { t } from "../../../locales/i18n.ts";
import TabNav from "../../molecules/TabNav.tsx";
import styles from "./Head.module.css";

type Props = {
  /** 選択中のタブ。 */
  current: "schedules" | "keywords";

  /** 右端に置く操作 (「追加」のボタン等)。 */
  action?: ReactNode;
};

/** 録画の画面の頭。予約とキーワード録画のタブを左に、操作を右端に置く。 */
export default function RecordingsHead({ current, action }: Props) {
  return (
    <div className={styles.head}>
      <TabNav
        label={t("recordings.tabsLabel")}
        items={[
          {
            id: "schedules",
            label: t("recordings.tabs.schedules"),
            linkProps: { to: "/recordings" },
          },
          {
            id: "keywords",
            label: t("recordings.tabs.keywords"),
            linkProps: { to: "/recordings/keywords" },
          },
        ]}
        current={current}
      />
      {action !== undefined && <div className={styles.action}>{action}</div>}
    </div>
  );
}
