import { useMemo } from "react";
import type { components } from "../../../lib/api/schema.d.ts";
import { formatHm } from "../../../lib/datetime.ts";
import { extractProgramMarks } from "../../../lib/program-status.ts";
import { t } from "../../../locales/i18n.ts";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import ProgramMarks from "../../atoms/ProgramMarks.tsx";
import styles from "./NowPlaying.module.css";

type Service = components["schemas"]["MirakurunService"];
type Program = components["schemas"]["MirakurunProgram"];

type Props = {
  /** 視聴中の局。印と局名に使う。 */
  service: Service;

  /** 放送中の番組。番組情報が無い局では渡さず、「番組情報なし」を出す。 */
  program?: Program;

  /** 現在時刻 (epoch ms)。進み具合の計算に使う。 */
  now: number;

  /** 番組情報を押したときに呼ぶ (番組詳細を開く)。 */
  onOpenDetail?: () => void;
};

/** 視聴画面でプレイヤーの下に置く、放送中の番組の枠。 */
export default function NowPlaying({ service, program, now, onOpenDetail }: Props) {
  // program.name からステータス記号 ([字] 等) を抽出し、表示名から除去する。
  const { name, marks } = useMemo(() => extractProgramMarks(program?.name), [program?.name]);

  if (!program) {
    return (
      <div className={styles.box}>
        <div className={styles.head}>
          <ChannelBadge service={service} size="xs" />
          <span className={styles.caption}>{service.name}</span>
        </div>
        <p className={styles.empty}>{t("watch.nowPlaying.none")}</p>
      </div>
    );
  }

  const progress =
    Number.isFinite(program.duration) && program.duration > 0
      ? Math.min(1, Math.max(0, (now - program.startAt) / program.duration))
      : 0;
  const title = (
    <>
      {name}
      <ProgramMarks marks={marks} variant="title" />
    </>
  );

  // 見出しの中のボタンを擬似要素で枠いっぱいに広げ、枠のどこを押しても開く。
  return (
    <div className={`${styles.box} ${onOpenDetail ? styles.selectable : ""}`}>
      <div className={styles.head}>
        <ChannelBadge service={service} size="xs" />
        <span className={styles.caption}>
          {service.name}
          {"　"}
          <span className={styles.time}>
            {formatHm(program.startAt)}–{formatHm(program.startAt + program.duration)}
          </span>
        </span>
      </div>
      <h2 className={styles.title}>
        {onOpenDetail ? (
          <button
            type="button"
            className={styles.select}
            title={t("watch.nowPlaying.open")}
            onClick={onOpenDetail}
          >
            {title}
          </button>
        ) : (
          title
        )}
      </h2>
      <div className={styles.bar} aria-hidden="true">
        <div className={styles.fill} style={{ width: `${progress * 100}%` }} />
      </div>
      {program.description && <p className={styles.description}>{program.description}</p>}
    </div>
  );
}
