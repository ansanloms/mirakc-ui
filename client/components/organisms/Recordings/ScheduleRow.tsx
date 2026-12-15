import type { components } from "../../../lib/api/schema.d.ts";
import { formatDayTimeRange } from "../../../lib/datetime.ts";
import { failedReasonText } from "../../../lib/recording-schedules.ts";
import { t } from "../../../locales/i18n.ts";
import Button from "../../atoms/Button.tsx";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import RecordingStatusBadge from "../../atoms/RecordingStatusBadge.tsx";
import ListRow from "../../molecules/ListRow.tsx";
import styles from "./ScheduleRow.module.css";

type Schedule = components["schemas"]["WebRecordingSchedule"];
type Service = components["schemas"]["MirakurunService"];

type Props = {
  /** 録画の予約。 */
  schedule: Schedule;

  /** 番組の局。無ければバッジと局名を出さない。 */
  service?: Service;

  /** 現在時刻 (epoch ms)。時刻の「今日」の判定に使う。データ源 (route) が注入する。 */
  currentEpochMs: number;

  /** 行を選ぶ (番組詳細を開く)。 */
  onSelect: () => void;

  /** 予約を取り消す。渡したときだけ「取り消す」を出す。 */
  onCancel?: () => void;
};

/** 予約済みは既定の状態なのでバッジを出さない。 */
const PLAIN_STATES: readonly Schedule["state"][] = ["scheduled", "tracking"];

/** 予約の 1 行。番組名・局・時刻を押せる行にし、状態のバッジと「取り消す」を末尾に置く。
 * 失敗した予約には、題の下に理由を 1 行で出す。 */
export default function ScheduleRow(props: Props) {
  const { program, state } = props.schedule;
  const reason = state === "failed" ? failedReasonText(props.schedule.failedReason) : undefined;
  const range = formatDayTimeRange(
    program.startAt,
    program.startAt + program.duration,
    props.currentEpochMs,
    t("recordings.today"),
  );

  return (
    <ListRow
      title={program.name || t("recordings.noName")}
      caption={
        <>
          <span className={styles.caption}>
            {props.service && (
              <span className={styles.service}>
                <ChannelBadge service={props.service} size="xs" />
                {props.service.name}
              </span>
            )}
            <span className={styles.time}>{range}</span>
          </span>
          {reason && <span className={styles.reason}>{reason}</span>}
        </>
      }
      onSelect={props.onSelect}
      trailing={
        <>
          {!PLAIN_STATES.includes(state) && <RecordingStatusBadge state={state} />}
          {props.onCancel && (
            <Button variant="quietDanger" size="sm" onClick={props.onCancel}>
              {t("recordings.cancel")}
            </Button>
          )}
        </>
      }
    />
  );
}
