import { useMemo } from "react";
import type { components } from "../../../lib/api/schema.d.ts";
import { formatHm, formatMonthDayWeekday } from "../../../lib/datetime.ts";
import { genreOf } from "../../../lib/genre.ts";
import { extractProgramMarks } from "../../../lib/program-status.ts";
import { t } from "../../../locales/i18n.ts";
import GenreTag from "../../atoms/GenreTag.tsx";
import ProgramMarks from "../../atoms/ProgramMarks.tsx";
import ProgramExtended from "../../molecules/Program/Extended.tsx";
import styles from "./InfoTab.module.css";

type Program = components["schemas"]["MirakurunProgram"];

type Props = {
  /** 視聴中の局の放送中の番組。無ければ「番組情報なし」を出す。 */
  program?: Program;
};

/** 視聴画面の「番組情報」タブ。番組名・日時と長さ・ジャンル・番組内容・詳細情報を常に出す。 */
export default function InfoTab({ program }: Props) {
  // program.name からステータス記号 ([字] 等) を抽出し、表示名から除去する。
  const { name, marks } = useMemo(() => extractProgramMarks(program?.name), [program?.name]);

  if (!program) {
    return (
      <div className={styles.tab}>
        <p className={styles.empty}>{t("watch.noProgram")}</p>
      </div>
    );
  }

  const genre = genreOf(program);
  const hasExtended = Object.keys(program.extended ?? {}).length > 0;
  const durationMin = Math.round(program.duration / 60000);

  return (
    <div className={styles.tab}>
      <h3 className={styles.title}>
        {name}
        <ProgramMarks marks={marks} variant="title" />
      </h3>
      <p className={styles.meta}>
        {formatMonthDayWeekday(program.startAt)}{" "}
        <span className={styles.mono}>
          {formatHm(program.startAt)} – {formatHm(program.startAt + program.duration)}
        </span>{" "}
        ({t("program.duration", { min: durationMin })})
      </p>
      <div className={styles.tags}>
        <GenreTag genreKey={genre.key} />
      </div>
      {program.description && <p className={styles.description}>{program.description}</p>}
      {hasExtended && (
        <section className={styles.section}>
          <h4 className={styles.heading}>{t("watch.info.extended")}</h4>
          <div className={styles.extended}>
            <ProgramExtended program={program} />
          </div>
        </section>
      )}
    </div>
  );
}
