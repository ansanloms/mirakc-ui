import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

import type { components } from "../../../lib/api/schema.d.ts";
import Button from "../../atoms/Button.tsx";
import { buttonClassName } from "../../atoms/buttonClassName.ts";
import Icon from "../../atoms/Icon.tsx";
import GenreTag from "../../atoms/GenreTag.tsx";
import RecordingStatusBadge from "../../atoms/RecordingStatusBadge.tsx";
import Panel from "../../molecules/Panel.tsx";
import ProgramDetailBody from "../../molecules/Program/DetailBody.tsx";
import { genreOf } from "../../../lib/genre.ts";
import { airStateOf } from "../../../lib/program-status.ts";
import { watchLinkProps } from "../../../lib/watch-search.ts";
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
  currentEpochMs: number;

  /** パネル・シートの最前面に出す要素 (トースト等)。`Panel` の `overlay` へそのまま渡す。 */
  overlay?: ReactNode;
};

/** 番組詳細。広い画面は右端のパネル、狭い画面は下からのシート。 */
export default function ProgramDetailPanel(props: Props) {
  const { program } = props;
  const genre = program ? genreOf(program) : undefined;

  // 放送状態。upcoming = 未開始 / airing = 放送中 / ended = 終了。
  // 録画予約は upcoming のときだけ、視聴は airing のときだけ可能。
  const now = props.currentEpochMs;
  const status = program ? airStateOf(program, now) : "upcoming";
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

  const actions = watchService ? (
    // 放送中: 視聴ページへ。
    <Link
      className={buttonClassName({ variant: "primary", className: styles.action })}
      {...watchLinkProps(watchService.id)}
    >
      <Icon name="play" size={16} />
      {t("program.detail.watch")}
    </Link>
  ) : status === "upcoming" ? (
    // 未開始: 録画予約 / 取り消し。
    props.recordingSchedule ? (
      <Button className={styles.action} onClick={handleCancel} disabled={props.loading}>
        {props.loading ? <Icon name="loader-circle" size={16} spin /> : <Icon name="x" size={16} />}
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
          <Icon name="circle-dot" size={16} />
        )}
        {t("program.detail.reserve")}
      </Button>
    )
  ) : // 終了: 操作なし。
  null;

  return (
    <Panel
      open={props.open}
      onClose={props.onClose}
      label={t("program.detail.label")}
      modal={props.modal}
      overlay={props.overlay}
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
        <ProgramDetailBody
          program={program}
          service={props.service}
          airing={status === "airing"}
          actions={actions}
        />
      )}
    </Panel>
  );
}
