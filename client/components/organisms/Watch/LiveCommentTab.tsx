import { Link, type LinkProps } from "@tanstack/react-router";
import type { LiveComment } from "../../../lib/live-comment.ts";
import type { LiveStatus } from "../../../hooks/use-live-comments.ts";
import { t } from "../../../locales/i18n.ts";
import Button from "../../atoms/Button.tsx";
import { buttonClassName } from "../../atoms/buttonClassName.ts";
import State from "../../molecules/State.tsx";
import CommentFeed from "./CommentFeed.tsx";
import styles from "./LiveCommentTab.module.css";

type Props = {
  /** 実況の接続の状態。 */
  status: LiveStatus;

  /** 接続中の取得元の表示名。 */
  sources: string[];

  /** 表示するコメント列 (古い順)。 */
  comments: LiveComment[];

  /** 「今すぐ再接続」を押す。 */
  onReconnect: () => void;

  /** 未設定の案内から開く設定画面へのリンク。 */
  settingsLinkProps: LinkProps;
};

/**
 * 実況コメントのタブ。上に接続の状態の行、その下にコメントの一覧か 0 件の案内を出す。
 * 局に取得元の対応が無いとき (`unconfigured`) は、設定への案内だけを出す。
 * 局を選んでいないとき (`idle`) は題だけを出す。
 */
export default function LiveCommentTab({
  status,
  sources,
  comments,
  onReconnect,
  settingsLinkProps,
}: Props) {
  if (status === "idle") {
    return (
      <div className={styles.tab}>
        <State card={false} title={t("watch.live.idle.title")} />
      </div>
    );
  }

  if (status === "unconfigured") {
    return (
      <div className={styles.tab}>
        <State
          card={false}
          title={t("watch.live.unconfigured.title")}
          description={t("watch.live.unconfigured.description")}
          action={
            <Link {...settingsLinkProps} className={buttonClassName()}>
              {t("watch.live.unconfigured.action")}
            </Link>
          }
        />
      </div>
    );
  }

  const disconnected = status === "disconnected";
  const failed = status === "failed";
  const lost = disconnected || failed;

  return (
    <div className={styles.tab}>
      <div className={styles.status}>
        <span
          className={`${styles.dot} ${lost ? styles.dotLost : status === "connecting" ? styles.dotDim : styles.dotOk}`}
          aria-hidden="true"
        />
        <span className={styles.statusText} role="status">
          {status === "connected"
            ? t("watch.live.status.connected", { sources: sources.join("・") })
            : status === "connecting"
              ? t("watch.live.status.connecting")
              : failed
                ? t("watch.live.status.failed")
                : t("watch.live.status.disconnected")}
        </span>
        {lost && (
          <Button variant="quiet" size="sm" onClick={onReconnect}>
            {failed ? t("watch.live.retry") : t("watch.live.reconnect")}
          </Button>
        )}
      </div>
      {comments.length === 0 ? (
        <State
          card={false}
          title={t("watch.live.empty.title")}
          description={t("watch.live.empty.description")}
        />
      ) : (
        <CommentFeed comments={comments} showSource hideJump={lost} />
      )}
    </div>
  );
}
