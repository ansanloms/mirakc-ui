import { useMemo } from "react";
import { Link } from "@tanstack/react-router";

import type { components } from "../../../lib/api/schema.d.ts";
import Badge from "../../atoms/Badge.tsx";
import Button from "../../atoms/Button.tsx";
import { buttonClassName } from "../../atoms/buttonClassName.ts";
import Icon from "../../atoms/Icon.tsx";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import GenreTag from "../../atoms/GenreTag.tsx";
import RecordingStatusBadge from "../../atoms/RecordingStatusBadge.tsx";
import ProgramMarks from "../../atoms/ProgramMarks.tsx";
import Panel from "../../molecules/Panel.tsx";
import ProgramExtended from "../../molecules/Program/Extended.tsx";
import { genreOf } from "../../../lib/genre.ts";
import { extractProgramMarks } from "../../../lib/program-status.ts";
import { formatHm, formatMonthDayWeekday } from "../../../lib/datetime.ts";
import { defaultWatchSearch } from "../../../lib/watch-search.ts";
import { t } from "../../../locales/i18n.ts";
import styles from "./DetailPanel.module.css";

type Program = components["schemas"]["MirakurunProgram"];
type Service = components["schemas"]["MirakurunService"];
type Schedule = components["schemas"]["WebRecordingSchedule"];

type Props = {
  /** 番組。 */
  program?: Program;

  /** サービス (チャンネル)。 */
  service?: Service;

  /** 録画予約。 */
  recordingSchedule?: Schedule;

  /** 録画予約する。 */
  addRecordingSchedule: (program: Program) => void | Promise<void>;

  /** 録画予約を解除する。 */
  removeRecordingSchedule: (program: Program) => void | Promise<void>;

  /** 更新中。 */
  loading: boolean;

  /** 表示状況。 */
  open: boolean;

  /** 閉じる。 */
  onClose: () => void;

  /** true でシート (幕つき)、false でパネル (背後を操作できる)。画面幅で決め、route が渡す。 */
  modal: boolean;

  /**
   * 現在時刻。放送状態 (未開始/放送中/終了) の判定に使う。component 内で時計を
   * 読まず、データ源 (route) が注入する。
   */
  currentDate: Temporal.ZonedDateTime;
};

/** 番組詳細。広い画面は右端のパネル、狭い画面は右からの全高のパネル (幕つき)。 */
export default function ProgramDetailPanel(props: Props) {
  const { program } = props;
  // program.name からステータス記号 ([字] 等) を抽出し、表示名から除去する。
  const { name: programName, marks } = useMemo(
    () => extractProgramMarks(program?.name),
    [program?.name],
  );
  const genre = program ? genreOf(program) : undefined;
  const hasExtended = program && Object.keys(program.extended ?? {}).length > 0;

  const durationMin = program ? Math.round(program.duration / 60000) : 0;

  // 放送状態。upcoming = 未開始 / airing = 放送中 / ended = 終了。
  // 録画予約は upcoming のときだけ、視聴は airing のときだけ可能。
  const now = props.currentDate.epochMilliseconds;
  const status: "upcoming" | "airing" | "ended" = !program
    ? "upcoming"
    : now < program.startAt
      ? "upcoming"
      : now < program.startAt + program.duration
        ? "airing"
        : "ended";
  const watchService = status === "airing" ? props.service : undefined;

  const handleReserve = () => {
    if (props.loading || !program) {
      return;
    }
    props.addRecordingSchedule(program);
  };

  const handleCancel = () => {
    if (props.loading || !program) {
      return;
    }
    props.removeRecordingSchedule(program);
  };

  return (
    <Panel
      open={props.open}
      onClose={props.onClose}
      label={t("program.detail.label")}
      modal={props.modal}
      focusKey={program?.id}
      header={
        program &&
        genre && (
          <>
            <GenreTag genreKey={genre.key} />
            {props.recordingSchedule && (
              <RecordingStatusBadge state={props.recordingSchedule.state} />
            )}
          </>
        )
      }
    >
      {program && genre && (
        <>
          <h2 className={styles.title}>
            {programName}
            <ProgramMarks marks={marks} variant="title" />
          </h2>

          <div className={styles.meta}>
            {props.service && (
              <div className={styles.metaRow}>
                <ChannelBadge service={props.service} size="sm" />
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
              {status === "airing" && (
                <Badge variant="recording">{t("program.detail.airing")}</Badge>
              )}
            </div>
          </div>

          {watchService ? (
            // 放送中: 視聴ページへ。
            <Link
              className={buttonClassName({ variant: "primary", className: styles.action })}
              to="/watch/$serviceId"
              params={{ serviceId: String(watchService.id) }}
              search={defaultWatchSearch}
              state={{ selected: true }}
            >
              <Icon name="play" size={16} />
              {t("program.detail.watch")}
            </Link>
          ) : status === "upcoming" ? (
            // 未開始: 録画予約 / 取り消し。
            props.recordingSchedule ? (
              <Button className={styles.action} onClick={handleCancel} disabled={props.loading}>
                {props.loading ? (
                  <Icon name="loader-circle" size={16} spin />
                ) : (
                  <Icon name="x" size={16} />
                )}
                {t("program.detail.cancelReserve")}
              </Button>
            ) : (
              <Button
                variant="danger"
                className={styles.action}
                onClick={handleReserve}
                disabled={props.loading}
              >
                {props.loading ? (
                  <Icon name="loader-circle" size={16} spin />
                ) : (
                  <span className={styles.recDot} />
                )}
                {t("program.detail.reserve")}
              </Button>
            )
          ) : // 終了: 操作なし。
          null}

          {program.description && <p className={styles.description}>{program.description}</p>}

          {hasExtended && (
            <div className={styles.extended}>
              <ProgramExtended program={program} />
            </div>
          )}
        </>
      )}
    </Panel>
  );
}
