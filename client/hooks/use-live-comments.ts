import { useCallback, useEffect, useState } from "react";
import type { CommentSourceId, SourceComment } from "../../server/lib/comments/types.ts";
import type { LiveComment } from "../lib/live-comment.ts";
import { formatHm } from "../lib/datetime.ts";

/**
 * 実況コメントの供給。
 *
 * server の SSE 中継 (`/api/comments/services/:id/stream`) を購読し、受信した
 * `SourceComment` を表示用の `LiveComment` に変換して積む。取得元 (ニコ生 /
 * NX-Jikkyo) の束ね方は server 側の責務。
 *
 * - `sources` イベント = サーバが購読できた取得元の一覧。空 = 実況非対応で
 *   EventSource を閉じる。取得元の有効/無効は設定画面 `/settings` で行う。
 * - コメント投稿は現状未対応 (受信専用)。
 *
 * 接続の状態 (`LiveStatus`) は次のイベントで決まる。
 * - 接続を張る (serviceId あり) = `connecting`。`sources` が届くまで。
 * - `sources` が 1 つ以上 = `connected`。空 = `unconfigured` (閉じる)。
 * - `onerror` で接続が `CLOSED` (server がエラーの応答を返した等。ブラウザは再接続しない) =
 *   `failed`。それ以外 = `disconnected`。EventSource の自動再接続で `sources` が再送されたら `connected`。
 * - serviceId が無い = `idle` (接続しない)。
 */

/** 実況の接続の状態。 */
export type LiveStatus =
  | "idle"
  | "unconfigured"
  | "connecting"
  | "connected"
  | "disconnected"
  | "failed";

/** `EventSource.CLOSED`。注入した実装に依らず数値で比べる。 */
const EVENT_SOURCE_CLOSED = 2;

export type LiveCommentsOptions = {
  /** EventSource の生成 (テスト差し替え用)。 */
  createEventSource?: (url: string) => EventSource;
  /** 保持する最大件数。超えたら古いものから捨てる。既定 300。 */
  limit?: number;
};

/** 名前の色 (oklch hue)。同じ投稿者は常に同じ色になるよう文字列から導出する。 */
function hueOf(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash % 360;
}

/** 受信コメントを表示用に変換する。匿名 (author 無し) は名前を出さない。 */
export function toLiveComment(comment: SourceComment): LiveComment {
  return {
    id: `${comment.source}:${comment.id}`,
    name: comment.author ?? "",
    colorHue: hueOf(comment.author ?? comment.source),
    text: comment.text,
    at: comment.at,
    time: formatHm(comment.at),
    me: false,
    source: comment.source,
  };
}

export function useLiveComments(
  serviceId: number | undefined,
  options: LiveCommentsOptions = {},
): {
  /** 受信したコメント (古い順)。 */
  comments: LiveComment[];
  /** 接続の状態。 */
  status: LiveStatus;
  /** サーバが購読できた取得元の一覧。 */
  sources: CommentSourceId[];
  /** 接続を閉じて張り直す。届いているコメントは消さない。 */
  reconnect: () => void;
} {
  const { createEventSource, limit = 300 } = options;
  const [comments, setComments] = useState<LiveComment[]>([]);
  const [status, setStatus] = useState<LiveStatus>(serviceId === undefined ? "idle" : "connecting");
  const [sources, setSources] = useState<CommentSourceId[]>([]);
  // reconnect のたびに増やして、接続の effect を張り直す。
  const [attempt, setAttempt] = useState(0);

  const reconnect = useCallback(() => setAttempt((n) => n + 1), []);

  // 局が変わったときだけコメントと取得元を捨てる (reconnect では残す)。
  useEffect(() => {
    setComments([]);
    setSources([]);
  }, [serviceId]);

  useEffect(() => {
    if (serviceId === undefined) {
      setStatus("idle");
      return;
    }
    setStatus("connecting");

    // cleanup 後 (局の切り替え・reconnect・unmount) に古い接続のイベントが
    // 届いても、状態を書き換えない。
    let active = true;
    const url = `/api/comments/services/${serviceId}/stream`;
    const source = createEventSource !== undefined ? createEventSource(url) : new EventSource(url);

    const onSources = (event: MessageEvent) => {
      if (!active) {
        return;
      }
      let list: unknown;
      try {
        list = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!Array.isArray(list) || list.length === 0) {
        // 実況非対応チャンネル。再接続しても変わらないため閉じる。
        setStatus("unconfigured");
        setSources([]);
        source.close();
        return;
      }
      setStatus("connected");
      setSources(list as CommentSourceId[]);
    };
    const onComment = (event: MessageEvent) => {
      if (!active) {
        return;
      }
      try {
        const comment: SourceComment = JSON.parse(event.data);
        const next = toLiveComment(comment);
        // 再接続のたびに server が直近のコメントを同じ id で送り直す。一覧に残っている
        // 分は id の走査で除く。一覧が limit 件に達していて先頭より古いコメントは、
        // 一覧から押し出された送り直しなので足さない。この 2 つで、捨てた id の掃除は要らない。
        setComments((prev) => {
          if (prev.some((c) => c.id === next.id)) {
            return prev;
          }
          if (prev.length >= limit && next.at < prev[0].at) {
            return prev;
          }
          return [...prev, next].slice(-limit);
        });
      } catch {
        // 不正なイベントは無視
      }
    };

    source.addEventListener("sources", onSources);
    source.addEventListener("comment", onComment);
    // 切断時は EventSource が自動再接続し、再接続後に sources が再送される。
    // CLOSED のまま届いた error は再接続されない。
    source.onerror = () => {
      if (active) {
        setStatus(source.readyState === EVENT_SOURCE_CLOSED ? "failed" : "disconnected");
      }
    };

    return () => {
      active = false;
      source.close();
    };
  }, [serviceId, attempt, createEventSource, limit]);

  return { comments, status, sources, reconnect };
}
