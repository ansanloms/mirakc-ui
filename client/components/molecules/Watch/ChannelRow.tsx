import type { components } from "../../../lib/api/schema.d.ts";
import { formatHm } from "../../../lib/datetime.ts";
import { genreOf } from "../../../lib/genre.ts";
import { t } from "../../../locales/i18n.ts";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import styles from "./ChannelRow.module.css";

type Service = components["schemas"]["MirakurunService"];
type Program = components["schemas"]["MirakurunProgram"];

type Props = {
  /** サービス (チャンネル)。 */
  service: Service;

  /** 放送中の番組。番組情報が無い局では渡さず、「番組情報なし」を出す。 */
  program?: Program;

  /** 次の番組。無ければ「次:」の行は出さない。 */
  nextProgram?: Program;

  /** 放送の進み具合 (0..1)。番組が無ければ使わない。 */
  progress: number;

  /** 視聴中か。 */
  active: boolean;

  /** 押したときにこの局を選ぶ。 */
  onSelect: () => void;
};

/** 視聴画面の局の一覧の 1 行。局の印・局名・番組名・ジャンルと放送時間・進み具合の棒・次の番組を並べる。 */
export default function ChannelRow(props: Props) {
  const progress = Math.max(0, Math.min(1, props.progress));

  return (
    <button
      type="button"
      className={`${styles.row} ${props.active ? styles.active : ""}`}
      aria-current={props.active ? "true" : undefined}
      onClick={props.onSelect}
    >
      <span className={styles.head}>
        <ChannelBadge service={props.service} size="xs" />
        <span className={styles.service}>{props.service.name}</span>
      </span>
      <span className={styles.info}>
        {props.program ? (
          <>
            <span className={styles.title}>{props.program.name ?? ""}</span>
            <span className={styles.meta}>
              {props.program.genres?.length ? `${genreOf(props.program).label} · ` : ""}
              {formatHm(props.program.startAt)}–
              {formatHm(props.program.startAt + props.program.duration)}
            </span>
            <span className={styles.bar} aria-hidden="true">
              <span className={styles.fill} style={{ width: `${progress * 100}%` }} />
            </span>
            {props.nextProgram && (
              <span className={styles.next}>
                {t("watch.select.next", { title: props.nextProgram.name ?? "" })}
              </span>
            )}
          </>
        ) : (
          <span className={`${styles.title} ${styles.none}`}>{t("watch.noProgram")}</span>
        )}
      </span>
    </button>
  );
}
