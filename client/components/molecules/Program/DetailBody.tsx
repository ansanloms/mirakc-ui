import { useMemo } from "react";
import type { ReactNode } from "react";

import type { components } from "../../../lib/api/schema.d.ts";
import Badge from "../../atoms/Badge.tsx";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import GenreTag from "../../atoms/GenreTag.tsx";
import ProgramMarks from "../../atoms/ProgramMarks.tsx";
import ProgramExtended from "./Extended.tsx";
import { formatHm, formatMonthDayWeekday } from "../../../lib/datetime.ts";
import { genreOf } from "../../../lib/genre.ts";
import { extractProgramMarks } from "../../../lib/program-status.ts";
import { t } from "../../../locales/i18n.ts";
import styles from "./DetailBody.module.css";

type Program = components["schemas"]["MirakurunProgram"];
type Service = components["schemas"]["MirakurunService"];

type Props = {
  /** 番組。 */
  program: Program;

  /** サービス (チャンネル)。無ければ局の行を出さない。 */
  service?: Service;

  /** 放送中。true で日時の横に「放送中」のバッジを出す。時刻は自分で取らず、呼び出し側が決める。 */
  airing?: boolean;

  /** true で頭にジャンルのチップを出す。パネルは頭のスロットに自前で出すので false。 */
  genre?: boolean;

  /** 記号と説明の間に出す操作 (ボタン等)。 */
  actions?: ReactNode;
};

/** 番組の中身 (番組名・局・日時・記号・操作・説明・項目)。番組の詳細のパネルと視聴の「番組情報」のタブが使う。 */
export default function ProgramDetailBody(props: Props) {
  const { program } = props;
  // program.name からステータス記号 ([字] 等) を抽出し、表示名から除去する。
  const { name, marks } = useMemo(() => extractProgramMarks(program.name), [program.name]);
  const hasExtended = Object.keys(program.extended ?? {}).length > 0;
  const durationMin = Math.round(program.duration / 60000);

  return (
    <>
      {props.genre && (
        <div className={styles.genre}>
          <GenreTag genreKey={genreOf(program).key} />
        </div>
      )}

      <h2 className={styles.title}>{name}</h2>

      <div className={styles.meta}>
        {props.service && (
          <div className={styles.metaRow}>
            <ChannelBadge service={props.service} size="md" />
            <span>{props.service.name}</span>
          </div>
        )}
        <div className={styles.metaRow}>
          <span>
            {formatMonthDayWeekday(program.startAt)}{" "}
            <span className={styles.mono}>
              {formatHm(program.startAt)} – {formatHm(program.startAt + program.duration)}
            </span>{" "}
            ({t("program.duration", { min: durationMin })})
          </span>
          {props.airing && <Badge variant="recording">{t("program.detail.airing")}</Badge>}
        </div>
        <ProgramMarks marks={marks} variant="title" />
      </div>

      {props.actions}

      {program.description && <p className={styles.description}>{program.description}</p>}

      {hasExtended && (
        <div className={styles.extended}>
          <ProgramExtended program={program} />
        </div>
      )}
    </>
  );
}
