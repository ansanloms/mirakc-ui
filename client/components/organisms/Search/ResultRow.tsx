import type { components } from "../../../lib/api/schema.d.ts";
import { formatHm } from "../../../lib/datetime.ts";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import RecordingStatusBadge from "../../atoms/RecordingStatusBadge.tsx";
import ListRow from "../../molecules/ListRow.tsx";
import styles from "./ResultRow.module.css";

type Program = components["schemas"]["MirakurunProgram"];
type Service = components["schemas"]["MirakurunService"];
type Schedule = components["schemas"]["WebRecordingSchedule"];

type Props = {
  /** 一致した番組。 */
  program: Program;

  /** 番組の局。無ければバッジと局名を出さない。 */
  service?: Service;

  /** 番組の録画予約。あれば、状態のバッジを末尾に出す。 */
  schedule?: Schedule;

  /** 行を選ぶ (番組詳細を開く)。 */
  onSelect: () => void;
};

/** 検索結果の 1 行。番組名・局・時刻を押せる行にし、予約があれば状態のバッジを末尾に置く。日は節の見出しが示すので、時刻に日付は付けない。 */
export default function ResultRow(props: Props) {
  const { program } = props;

  return (
    <ListRow
      title={program.name}
      caption={
        <span className={styles.caption}>
          {props.service && (
            <span className={styles.service}>
              <ChannelBadge service={props.service} size="xs" />
              {props.service.name}
            </span>
          )}
          <span className={styles.time}>
            {formatHm(program.startAt)} – {formatHm(program.startAt + program.duration)}
          </span>
        </span>
      }
      onSelect={props.onSelect}
      trailing={props.schedule && <RecordingStatusBadge state={props.schedule.state} />}
    />
  );
}
