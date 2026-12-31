import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { LiveComment } from "../../../lib/live-comment.ts";
import { t } from "../../../locales/i18n.ts";
import Button from "../../atoms/Button.tsx";
import Comment from "../../molecules/Watch/Comment.tsx";
import styles from "./CommentFeed.module.css";

type Props = {
  /** 表示するコメント列 (古い順)。 */
  comments: LiveComment[];

  /** 映像上のオーバーレイ表示 (プレイヤーのコメント表示用)。 */
  onVideo?: boolean;

  /** 各コメントに取得元バッジを出す。 */
  showSource?: boolean;

  /** 「最新へ」を出さない (接続が切れているとき)。 */
  hideJump?: boolean;
};

/**
 * 実況コメントの feed。新着で最下部に自動スクロールし、ユーザが上に
 * スクロール中は追従を止めて「最新へ」ボタンを出す。実況タブとプレイヤーの
 * コメントオーバーレイの両方から使う。
 *
 * onVideo (プレイヤー内) ではユーザスクロールを想定しない:
 * スクロールバーも「最新へ」ボタンも出さず、常に最新へ追従する。
 */
export default function CommentFeed({
  comments,
  onVideo = false,
  showSource = false,
  hideJump = false,
}: Props) {
  const feedRef = useRef<HTMLDivElement>(null);
  // 最下部付近に居るときだけ自動スクロールで追従する (stick 判定)。
  const stick = useRef(true);
  // 前に見た scrollTop。上へ動いたか (= 手で離れたか) の判定に使う。
  const lastTop = useRef(0);
  const [away, setAway] = useState(false);

  // 最後に見た feed の寸法。領域の拡大でブラウザが scrollTop を切り詰めた scroll を、
  // 手動の上スクロールと取り違えないために使う。
  const size = useRef({ width: -1, height: -1 });

  const scrollToEnd = useCallback((el: HTMLElement) => {
    el.scrollTop = el.scrollHeight;
    lastTop.current = el.scrollTop;
    size.current = { width: el.clientWidth, height: el.clientHeight };
    setAway(false);
  }, []);

  // DOM が伸びたのと同じ処理の中で末尾へ送る。useEffect だと、伸びた後・送る前に
  // scroll イベントが処理され、末尾から離れたと誤判定する。
  useLayoutEffect(() => {
    const el = feedRef.current;
    if (el && (onVideo || stick.current)) {
      scrollToEnd(el);
    }
  }, [comments, onVideo, scrollToEnd]);

  // 表示領域の寸法が変わると scrollTop は据え置きのまま末尾から外れるので、追従中は送り直す。
  useEffect(() => {
    const el = feedRef.current;
    if (!el || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(() => {
      if (onVideo || stick.current) {
        scrollToEnd(el);
      } else {
        size.current = { width: el.clientWidth, height: el.clientHeight };
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [onVideo, scrollToEnd]);

  const onScroll = () => {
    const el = feedRef.current;
    if (el) {
      const resized =
        el.clientWidth !== size.current.width || el.clientHeight !== size.current.height;
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 60) {
        stick.current = true;
        setAway(false);
      } else if (!resized && el.scrollTop < lastTop.current) {
        // 追加や自動スクロールでは scrollTop は小さくならない。上へ動いたときだけ離脱。
        // 寸法が変わった scroll は、ブラウザの切り詰めの可能性があるので除く。
        stick.current = false;
        setAway(true);
      }
      lastTop.current = el.scrollTop;
      size.current = { width: el.clientWidth, height: el.clientHeight };
    }
  };

  const jump = () => {
    const el = feedRef.current;
    stick.current = true;
    setAway(false);
    if (el) {
      if (typeof el.scrollTo === "function") {
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      } else {
        el.scrollTop = el.scrollHeight;
      }
    }
  };

  return (
    <div className={`${styles.feedWrap} ${onVideo ? styles.onVideo : ""}`}>
      <div className={styles.feed} ref={feedRef} onScroll={onVideo ? undefined : onScroll}>
        {comments.map((comment) => (
          <Comment key={comment.id} comment={comment} onVideo={onVideo} showSource={showSource} />
        ))}
      </div>
      {!onVideo && away && !hideJump && (
        <Button icon="arrow-down" className={styles.jumpBtn} onClick={jump}>
          {t("watch.live.jumpToLatest")}
        </Button>
      )}
    </div>
  );
}
