import type { CSSProperties, Ref } from "react";
import { Link } from "@tanstack/react-router";
import type { components } from "../../../lib/api/schema.d.ts";
import { formatH, formatHm } from "../../../lib/datetime.ts";
import { defaultWatchSearch } from "../../../lib/watch-search.ts";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import ServiceLogo from "../../atoms/ServiceLogo.tsx";
import Icon from "../../atoms/Icon.tsx";
import ProgramCell from "../../molecules/Program/Cell.tsx";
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

/** 縦軸の分の位置。1 分の高さは Table.module.css の `--minute`。 */
function minutes(n: number): string {
  return `calc(var(--minute) * ${n})`;
}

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

  return (
    <div
      className={styles.scroll}
      ref={props.scrollRef}
      style={{ "--hours": hourCount } as CSSProperties}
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
              <ChannelBadge service={service} size="sm" />
              <ServiceLogo service={service} />
              <span className={styles.serviceName}>{service.name}</span>
              <span className={styles.serviceIcon}>
                <Icon name="play" size={16} />
              </span>
            </Link>
          ))}
        </div>

        <div className={styles.body}>
          <div className={styles.times}>
            {[...Array(hourCount)].map((_, hour) => (
              <span key={hour} className={styles.hour} style={{ top: minutes(hour * 60) }}>
                {formatH(fromMs + hour * 60 * MINUTE_MS)}
              </span>
            ))}
            {showNow && (
              <span
                className={styles.nowChip}
                data-now="chip"
                style={{ "--now": minutes(nowMinutes) } as CSSProperties}
              >
                {formatHm(now)}
              </span>
            )}
          </div>

          {services.map((service) => (
            <div key={service.id} className={styles.column}>
              {programs
                .filter((program) => program.serviceId === service.serviceId)
                .map((program) => {
                  // 表の範囲の端で切る。
                  const start = Math.max((program.startAt - fromMs) / MINUTE_MS, 0);
                  const end = Math.min(
                    (program.startAt + program.duration - fromMs) / MINUTE_MS,
                    maxEnd,
                  );
                  return (
                    <div
                      key={program.id}
                      className={styles.slot}
                      style={{
                        top: minutes(start),
                        height: `calc(${minutes(end - start)} - 2px)`,
                      }}
                    >
                      <ProgramCell
                        program={program}
                        state={stateOf.get(program.id)}
                        now={now}
                        visibleMinutes={end - start}
                        onSelect={() => props.setProgram(program)}
                      />
                    </div>
                  );
                })}
            </div>
          ))}

          {showNow && (
            <div
              className={styles.nowLine}
              data-now="line"
              style={{ top: minutes(nowMinutes) }}
              aria-hidden="true"
            />
          )}
        </div>
      </div>
    </div>
  );
}
