import type { CSSProperties, Ref } from "react";
import { Link } from "@tanstack/react-router";
import type { components } from "../../../lib/api/schema.d.ts";
import { formatH, formatHm } from "../../../lib/datetime.ts";
import { defaultWatchSearch } from "../../../lib/watch-search.ts";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import Icon from "../../atoms/Icon.tsx";
import ProgramCell from "../../molecules/Program/Cell.tsx";
import State from "../../molecules/State.tsx";
import { t } from "../../../locales/i18n.ts";
import styles from "./Table.module.css";

type Props = {
  /** 配局一覧 (channel type で絞り込み済み)。 */
  services: components["schemas"]["MirakurunService"][];

  /** 番組一覧。 */
  programs: components["schemas"]["MirakurunProgram"][];

  /** 録画予約一覧。 */
  recordingSchedules: components["schemas"]["WebRecordingSchedule"][];

  /** 表示開始日時 (epoch ms)。 */
  displayFromMs: number;

  /** 表示終了日時 (epoch ms)。 */
  displayToMs: number;

  /** 番組を選択する (詳細のパネルを開く)。 */
  setProgram: (program: components["schemas"]["MirakurunProgram"]) => void;

  /**
   * 現在時刻。現在時刻ラインの位置に使う。component 内で時計を読まず、
   * データ源 (route) が注入する。
   */
  currentDate: Temporal.ZonedDateTime;

  /** スクロールする要素 (表の外枠) への ref。呼び出し側がスクロール位置を戻すのに使う。 */
  scrollRef?: Ref<HTMLDivElement>;
};

const MINUTE_MS = 60 * 1000;

export default function ProgramTable(props: Props) {
  const fromMs = props.displayFromMs;
  const toMs = props.displayToMs;
  const hourCount = Math.round((toMs - fromMs) / (60 * MINUTE_MS));
  const maxEnd = 60 * hourCount;

  const programs = props.programs.filter(
    (program) =>
      program.name && program.startAt < toMs && program.startAt + program.duration > fromMs,
  );

  const services = props.services.filter((service) =>
    programs.some((program) => program.serviceId === service.serviceId),
  );

  const now = props.currentDate.epochMilliseconds;
  const showNow = fromMs <= now && now < toMs;
  const nowMinutes = (now - fromMs) / MINUTE_MS;

  const stateOf = new Map(
    props.recordingSchedules.map((schedule) => [schedule.program.id, schedule.state]),
  );

  // 現在の分の行 (1 始まり)。線は行の上端から、分の端数ぶん下げる。
  const nowRow = Math.min(Math.floor(nowMinutes), maxEnd - 1) + 1;
  const nowOffset = nowMinutes - Math.floor(nowMinutes);
  // 線とチップは現在の分の行に置く高さ 0 の要素で、行の高さに寄与しない。
  // --now-above / --now-below は、チップを表の内側に収めるのに使う、その行の上と下の最小の高さ (行数)。
  const nowStyle = {
    gridRow: nowRow,
    "--now-offset": nowOffset,
    "--now-above": nowRow - 1,
    "--now-below": maxEnd - nowRow + 1,
  } as CSSProperties;

  if (services.length === 0) {
    return (
      <State
        card={false}
        title={t("program.noPrograms.title")}
        description={t("program.noPrograms.description")}
      />
    );
  }

  return (
    <div
      className={styles.scroll}
      ref={props.scrollRef}
      style={{ "--hours": hourCount, "--services": services.length } as CSSProperties}
    >
      <div className={styles.inner}>
        <div className={styles.head}>
          <div className={styles.corner} />
          {services.map((service) => (
            <Link
              key={service.id}
              to="/watch/$serviceId"
              params={{ serviceId: String(service.id) }}
              search={defaultWatchSearch}
              state={{ selected: true }}
              className={styles.serviceHeader}
              aria-label={t("program.watchService", { name: service.name })}
            >
              <ChannelBadge service={service} size="md" />
              <span className={styles.serviceName}>{service.name}</span>
              <span className={styles.serviceIcon}>
                <Icon name="play" size={16} />
              </span>
            </Link>
          ))}
        </div>

        {/* 1 分 = 1 行。中身が行の合計より高い番組は、その時間帯の行 (全列で共通) を伸ばす。 */}
        <div
          className={styles.body}
          style={{
            gridTemplateColumns: `var(--time-col) repeat(${services.length}, var(--column-basis))`,
            gridTemplateRows: `repeat(${maxEnd}, minmax(var(--minute), auto))`,
          }}
        >
          {services.map((service, index) => (
            <div
              key={service.id}
              className={styles.columnLine}
              style={{ gridColumn: index + 2 }}
              aria-hidden="true"
            />
          ))}

          {[...Array(hourCount)].map((_, hour) => (
            <div
              key={hour}
              className={styles.hourRule}
              style={{ gridRow: `${hour * 60 + 1} / ${hour * 60 + 61}` }}
              aria-hidden="true"
            />
          ))}

          {services.map((service, index) =>
            programs
              .filter((program) => program.serviceId === service.serviceId)
              .flatMap((program) => {
                // 分の行に丸める。丸めた結果が表の範囲の外なら描かない (行を足してしまうため)。
                const rawStart = Math.round((program.startAt - fromMs) / MINUTE_MS);
                const rawEnd = Math.round(
                  (program.startAt + program.duration - fromMs) / MINUTE_MS,
                );
                if (rawStart >= maxEnd || rawEnd <= 0) {
                  return [];
                }
                const start = Math.min(Math.max(rawStart, 0), maxEnd - 1);
                const end = Math.min(Math.max(rawEnd, start + 1), maxEnd);
                return [
                  <div
                    key={program.id}
                    className={styles.slot}
                    data-program-id={program.id}
                    style={{ gridColumn: index + 2, gridRow: `${start + 1} / ${end + 1}` }}
                  >
                    <ProgramCell
                      program={program}
                      state={stateOf.get(program.id)}
                      now={now}
                      onSelect={() => props.setProgram(program)}
                    />
                  </div>,
                ];
              }),
          )}

          {[...Array(hourCount)].map((_, hour) => (
            <div
              key={hour}
              className={styles.hour}
              style={{ gridRow: `${hour * 60 + 1} / ${hour * 60 + 61}` }}
            >
              {formatH(fromMs + hour * 60 * MINUTE_MS)}
            </div>
          ))}

          {showNow && (
            <>
              <div className={styles.nowChip} data-now="chip" style={nowStyle}>
                <span className={styles.nowChipLabel}>{formatHm(now)}</span>
              </div>
              <div className={styles.nowLine} data-now="line" style={nowStyle} aria-hidden="true" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
