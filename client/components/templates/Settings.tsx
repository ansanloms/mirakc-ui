import type { ReactNode } from "react";
import { ToastContext, useToast } from "../../hooks/use-toast.ts";
import { t } from "../../locales/i18n.ts";
import Button from "../atoms/Button.tsx";
import SectionTitle from "../atoms/SectionTitle.tsx";
import Skeleton from "../atoms/Skeleton.tsx";
import State from "../molecules/State.tsx";
import Toast from "../molecules/Toast.tsx";
import DisplaySection, { type DisplaySectionProps } from "../organisms/Settings/DisplaySection.tsx";
import LiveCommentSection, {
  type LiveCommentSectionProps,
} from "../organisms/Settings/LiveCommentSection.tsx";
import NotificationSection, {
  type NotificationSectionProps,
} from "../organisms/Settings/NotificationSection.tsx";
import styles from "./Settings.module.css";

/** 節の取得の状態。ready のときだけ節の props を持つ。 */
type SectionState<P> =
  | { status: "loading" | "error"; onRetry: () => void }
  | ({ status: "ready"; onRetry: () => void } & P);

type Props = {
  /** 「表示」の節。取得に依らないので常に出す。 */
  display: DisplaySectionProps;

  /** 「通知」の節。トーストは template が出すので onToast は要らない。 */
  notification: SectionState<Omit<NotificationSectionProps, "onToast">>;

  /** 「実況コメント」の節。トーストは template が出すので onToast は要らない。 */
  liveComment: SectionState<Omit<LiveCommentSectionProps, "onToast">>;

  /** 重なり (対応の登録・編集のダイアログ) 用のスロット。子ルートの Outlet を流し込む。 */
  children?: ReactNode;
};

type FrameProps = {
  status: "loading" | "error" | "ready";
  onRetry: () => void;
  /** 節の見出し。loading と error で出す。 */
  title: string;
  loadingLabel: string;
  errorTitle: string;
  errorDescription: string;
  /** loading の骨組みの高さ。 */
  skeletons: string[];
  ready: ReactNode;
};

/** 節ごとの枠。ready は節、loading は骨組み、error は取得失敗の表示を出す。 */
function SectionFrame(props: FrameProps) {
  if (props.status === "ready") {
    return <>{props.ready}</>;
  }
  if (props.status === "loading") {
    return (
      <section className={styles.skeletonSection} role="status" aria-label={props.loadingLabel}>
        <SectionTitle>{props.title}</SectionTitle>
        <div className={styles.skeletonBody}>
          {props.skeletons.map((height) => (
            <Skeleton key={height} height={height} radius="card" />
          ))}
        </div>
      </section>
    );
  }
  return (
    <section className={styles.skeletonSection}>
      <SectionTitle>{props.title}</SectionTitle>
      <State
        variant="error"
        title={props.errorTitle}
        description={props.errorDescription}
        action={
          <Button icon="refresh-cw" onClick={props.onRetry}>
            {t("common.retry")}
          </Button>
        }
      />
    </section>
  );
}

/**
 * 設定の 1 ページ。どの状態でも同じ 2 列で、左に表示と通知、右に実況コメントを置く。
 * 通知と実況コメントは取得の状態を節ごとに持ち、片方が読み込み中・失敗でももう片方は出す。
 * 表示の節 (テーマ) は取得に依らないので状態の分岐の外に置き、状態が変わっても作り直さない。
 * 節の結果のトーストは、ページで 1 つ持ってここで出す。
 */
export default function Settings(props: Props) {
  const { toast, show } = useToast();
  const { notification, liveComment } = props;

  return (
    <>
      <main className={styles.page}>
        <div className={styles.pageInner}>
          <div className={styles.columns}>
            <div className={styles.column}>
              <DisplaySection {...props.display} />
              <SectionFrame
                status={notification.status}
                onRetry={notification.onRetry}
                title={t("notification.title")}
                loadingLabel={t("settings.notificationLoading")}
                errorTitle={t("settings.notificationLoadFailed")}
                errorDescription={t("settings.notificationLoadFailedDescription")}
                skeletons={["15.2rem", "22.4rem"]}
                ready={
                  notification.status === "ready" && (
                    <NotificationSection {...notification} onToast={show} />
                  )
                }
              />
            </div>
            <div className={styles.column}>
              <SectionFrame
                status={liveComment.status}
                onRetry={liveComment.onRetry}
                title={t("liveComment.title")}
                loadingLabel={t("settings.liveCommentLoading")}
                errorTitle={t("settings.liveCommentLoadFailed")}
                errorDescription={t("settings.liveCommentLoadFailedDescription")}
                skeletons={["22.4rem"]}
                ready={
                  liveComment.status === "ready" && (
                    <LiveCommentSection {...liveComment} onToast={show} />
                  )
                }
              />
            </div>
          </div>
        </div>
      </main>

      <ToastContext.Provider value={show}>{props.children}</ToastContext.Provider>

      {toast !== null && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          leaving={toast.leaving}
          action={toast.action}
        />
      )}
    </>
  );
}
