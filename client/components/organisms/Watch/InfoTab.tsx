import type { components } from "../../../lib/api/schema.d.ts";
import { airStateOf } from "../../../lib/program-status.ts";
import { t } from "../../../locales/i18n.ts";
import ProgramDetailBody from "../../molecules/Program/DetailBody.tsx";
import styles from "./InfoTab.module.css";

type Program = components["schemas"]["MirakurunProgram"];
type Service = components["schemas"]["MirakurunService"];

type Props = {
  /** 視聴中の局の放送中の番組。無ければ「番組情報なし」を出す。 */
  program?: Program;

  /** 視聴中の局。 */
  service?: Service;

  /** 現在時刻 (epoch ms)。「放送中」のバッジの判定に使う。component 内で時計を読まず、データ源が注入する。 */
  now: number;
};

/** 視聴画面の「番組情報」タブ。番組の詳細のパネルと同じ部品で描く (操作のボタンは出さない)。 */
export default function InfoTab({ program, service, now }: Props) {
  if (!program) {
    return (
      <div className={styles.tab}>
        <p className={styles.empty}>{t("watch.noProgram")}</p>
      </div>
    );
  }

  return (
    <div className={styles.tab}>
      <ProgramDetailBody
        program={program}
        service={service}
        airing={airStateOf(program, now) === "airing"}
        genre
      />
    </div>
  );
}
