import { type ReactNode, useMemo, useState } from "react";
import type { components } from "../../lib/api/schema.d.ts";
import { FINISHED_STATES, mergeFinished } from "../../lib/recording-schedules.ts";
import { serviceOfProgram } from "../../lib/service.ts";
import { t } from "../../locales/i18n.ts";
import { useToast } from "../../hooks/use-toast.ts";
import Button from "../atoms/Button.tsx";
import SectionTitle from "../atoms/SectionTitle.tsx";
import ConfirmDialog from "../molecules/ConfirmDialog.tsx";
import List from "../molecules/List.tsx";
import ListSkeleton from "../molecules/ListSkeleton.tsx";
import State from "../molecules/State.tsx";
import Toast from "../molecules/Toast.tsx";
import RecordingsHead from "../organisms/Recordings/Head.tsx";
import RecordingScheduleRow from "../organisms/Recordings/ScheduleRow.tsx";
import styles from "./Recordings.module.css";

type Schedule = components["schemas"]["WebRecordingSchedule"];
type Service = components["schemas"]["MirakurunService"];

const NO_SCHEDULES: Schedule[] = [];
const NO_SERVICES: Service[] = [];

/** 取り消せるのは、まだ録画が始まっていない予約だけ。録画中と終了した予約には出さない。 */
function canCancel(schedule: Schedule): boolean {
  return schedule.state !== "recording" && !FINISHED_STATES.includes(schedule.state);
}

type Props = {
  /** 一覧の状態。loading は一覧の位置を骨組みに、error は取得失敗の表示にする。 */
  status: "loading" | "error" | "ready";

  /** error の「再試行」。 */
  onRetry: () => void;

  /** 録画の予約。ready のときに渡す。 */
  schedules?: Schedule[];

  /**
   * mirakc の録画の履歴。「終了」の節に、予約の finished・failed と合わせて出す (同じ番組は 1 つ)。
   * 取得中・失敗・履歴を持たない mirakc では渡さない。
   */
  history?: Schedule[];

  /** 局名とバッジの解決に使う局の一覧。取得に失敗したときは渡さず、局名なしで出す。 */
  services?: Service[];

  /** 現在時刻 (epoch ms)。時刻の「今日」の判定に使う。データ源 (route) が注入する。 */
  currentEpochMs: number;

  /** 予約の行を選ぶ (番組詳細を開く)。 */
  onSelect: (schedule: Schedule) => void;

  /** 予約を取り消す。失敗は reject。結果は template がトーストで出す。 */
  onCancel: (schedule: Schedule) => Promise<void>;

  /** 予約が無いときの「番組表を開く」。 */
  onOpenProgramGuide: () => void;

  /** 重なり (番組詳細のパネル) 用のスロット。一覧と同じ枠に入る。 */
  children?: ReactNode;
};

/**
 * 録画の画面の「予約」タブ。予約を「これから」(開始が近い順) と「終了」(新しい順) の節に
 * 分けて並べる。行を押すと番組詳細が開く (`children` に route が流し込む)。取り消しは確認の
 * ダイアログを挟み、結果をトーストで出す。録画中の予約は取り消せない。
 */
export default function Recordings(props: Props) {
  const { toast, show } = useToast();
  const schedules = props.schedules ?? NO_SCHEDULES;
  const services = props.services ?? NO_SERVICES;

  const upcoming = useMemo(
    () =>
      schedules
        .filter((s) => !FINISHED_STATES.includes(s.state))
        .sort((a, b) => a.program.startAt - b.program.startAt),
    [schedules],
  );
  const finished = useMemo(
    () => mergeFinished(schedules, props.history),
    [schedules, props.history],
  );

  // 取り消しの確認。閉じる動き中も題を出せるよう、対象は閉じても残す。
  const [removing, setRemoving] = useState<Schedule | null>(null);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removePending, setRemovePending] = useState(false);

  const askCancel = (schedule: Schedule) => {
    setRemoving(schedule);
    setRemoveOpen(true);
  };

  // 結果はトーストで伝わるので、成功でも失敗でも確認は閉じる。
  const cancel = (schedule: Schedule) => {
    setRemovePending(true);
    props
      .onCancel(schedule)
      .then(() => show(t("recordings.toast.cancelled"), "success"))
      .catch(() => show(t("recordings.toast.cancelFailed"), "error"))
      .finally(() => {
        setRemovePending(false);
        setRemoveOpen(false);
      });
  };

  const renderRow = (schedule: Schedule) => (
    <RecordingScheduleRow
      key={schedule.program.id}
      schedule={schedule}
      service={serviceOfProgram(services, schedule.program)}
      currentEpochMs={props.currentEpochMs}
      onSelect={() => props.onSelect(schedule)}
      onCancel={canCancel(schedule) ? () => askCancel(schedule) : undefined}
    />
  );

  return (
    <div className={styles.frame}>
      <main className={styles.page}>
        <div className={styles.pageInner}>
          <RecordingsHead current="schedules" />
          {props.status === "loading" && <ListSkeleton rows={5} label={t("common.loading")} />}
          {props.status === "error" && (
            <State
              variant="error"
              title={t("recordings.loadFailed")}
              description={t("recordings.loadFailedDescription")}
              action={
                <Button icon="refresh-cw" onClick={props.onRetry}>
                  {t("common.retry")}
                </Button>
              }
            />
          )}
          {props.status === "ready" && upcoming.length === 0 && finished.length === 0 && (
            <State
              title={t("recordings.empty.title")}
              description={t("recordings.empty.description")}
              action={
                <Button onClick={props.onOpenProgramGuide}>
                  {t("recordings.openProgramGuide")}
                </Button>
              }
            />
          )}
          {props.status === "ready" && upcoming.length > 0 && (
            <section className={styles.section}>
              <SectionTitle as="h3">{t("recordings.section.upcoming")}</SectionTitle>
              <List>{upcoming.map(renderRow)}</List>
            </section>
          )}
          {props.status === "ready" && finished.length > 0 && (
            <section className={styles.section}>
              <SectionTitle as="h3">{t("recordings.section.finished")}</SectionTitle>
              <List>{finished.map(renderRow)}</List>
            </section>
          )}
        </div>
      </main>

      <ConfirmDialog
        open={removeOpen}
        danger
        pending={removePending}
        title={t("recordings.cancelDialog.title", {
          name: removing?.program.name || t("recordings.noName"),
        })}
        confirmLabel={t("recordings.cancel")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => removing && cancel(removing)}
        onCancel={() => setRemoveOpen(false)}
      />

      {props.children}

      {toast !== null && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          leaving={toast.leaving}
          action={toast.action}
        />
      )}
    </div>
  );
}
