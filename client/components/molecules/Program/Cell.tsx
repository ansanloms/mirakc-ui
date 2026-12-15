import { useMemo } from "react";

import type { components } from "../../../lib/api/schema.d.ts";
import { formatHm } from "../../../lib/datetime.ts";
import type { GenreKey } from "../../../lib/genre.ts";
import { genreOf } from "../../../lib/genre.ts";
import { extractProgramMarks } from "../../../lib/program-status.ts";
import { t } from "../../../locales/i18n.ts";
import Badge from "../../atoms/Badge.tsx";
import ProgramMarks from "../../atoms/ProgramMarks.tsx";
import styles from "./Cell.module.css";

type RecordingScheduleState = components["schemas"]["RecordingScheduleState"];

type Props = {
  /** 番組。 */
  program: components["schemas"]["MirakurunProgram"];

  /** 録画予約の状態。予約と録画中だけ枠とバッジを出す。 */
  state?: RecordingScheduleState;

  /** 現在時刻 (epoch ms)。終わった番組の判定に使う。 */
  now: number;

  /** 表に出る長さ (分)。表の範囲で切られた番組に渡す。既定は番組の長さ。 */
  visibleMinutes?: number;

  /** 番組を選ぶ (詳細のパネルを開く)。 */
  onSelect: () => void;
};

const GENRE_CLASS: Record<GenreKey, string> = {
  news: styles.genreNews,
  sports: styles.genreSports,
  wideshow: styles.genreWideshow,
  drama: styles.genreDrama,
  music: styles.genreMusic,
  variety: styles.genreVariety,
  movie: styles.genreMovie,
  anime: styles.genreAnime,
  documentary: styles.genreDocumentary,
  performance: styles.genrePerformance,
  education: styles.genreEducation,
  welfare: styles.genreWelfare,
  other: styles.genreOther,
};

/** これ未満 (分) は中身を出さない。 */
const TINY_UNDER = 6;

/** これ未満 (分) は 1 行にする。 */
const SHORT_UNDER = 16;

/** 予約か録画中か。録画済み・失敗は表に印を出さない。 */
function markOf(state?: RecordingScheduleState): "reserved" | "recording" | undefined {
  switch (state) {
    case "scheduled":
    case "tracking":
    case "rescheduling":
      return "reserved";
    case "recording":
      return "recording";
    default:
      return undefined;
  }
}

/** 番組表のセル。長さで通常・短い・ごく短いの 3 段階に出し分ける。 */
export default function ProgramCell({ program, state, now, visibleMinutes, onSelect }: Props) {
  const { name, marks } = useMemo(() => extractProgramMarks(program.name), [program.name]);
  const minutes = visibleMinutes ?? program.duration / 60000;
  const tier = minutes < TINY_UNDER ? "tiny" : minutes < SHORT_UNDER ? "short" : "normal";
  const mark = markOf(state);
  const past = program.startAt + program.duration <= now;
  const time = formatHm(program.startAt);
  const suffix =
    mark === "reserved"
      ? ` ${t("program.cell.reservedLabel")}`
      : mark === "recording"
        ? ` ${t("program.recordingStatus.recording")}`
        : "";
  const label = `${time} ${name}${suffix}`;

  return (
    <button
      type="button"
      className={`${styles.cell} ${GENRE_CLASS[genreOf(program).key]}`}
      data-tier={tier}
      data-mark={mark}
      data-past={past}
      aria-label={label}
      title={label}
      onClick={onSelect}
    >
      {tier === "normal" && (
        <span className={styles.body}>
          <span className={styles.head}>
            <span className={styles.time}>{time}</span>
            <ProgramMarks marks={marks} variant="grid" max={4} />
            {mark && (
              <Badge size="sm" variant={mark} className={styles.badge}>
                {mark === "reserved"
                  ? t("program.cell.reserved")
                  : t("program.recordingStatus.recording")}
              </Badge>
            )}
          </span>
          <span className={styles.title}>{name}</span>
        </span>
      )}
      {tier === "short" && (
        <>
          <span className={styles.time}>{time}</span>
          <span className={styles.titleShort}>{name}</span>
        </>
      )}
    </button>
  );
}
