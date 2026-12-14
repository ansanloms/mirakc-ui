import SectionTitle from "../../atoms/SectionTitle.tsx";
import Segmented from "../../atoms/Segmented.tsx";
import List from "../../molecules/List.tsx";
import ListRow from "../../molecules/ListRow.tsx";
import type { ColorScheme } from "../../../lib/color-scheme.ts";
import { t } from "../../../locales/i18n.ts";
import styles from "./DisplaySection.module.css";

export type DisplaySectionProps = {
  /** 選択中のテーマ。 */
  colorScheme: ColorScheme;

  /** テーマを選び直す。 */
  onColorSchemeChange: (scheme: ColorScheme) => void;
};

/** 設定の「表示」の節。テーマ (自動 / ライト / ダーク) を選ぶ。 */
export default function DisplaySection(props: DisplaySectionProps) {
  return (
    <section className={styles.section}>
      <SectionTitle>{t("settings.display.title")}</SectionTitle>
      <List>
        <ListRow
          title={t("settings.display.theme")}
          trailing={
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
          }
        />
      </List>
    </section>
  );
}
