import { Hono } from "hono";
import { describeRoute, resolver } from "hono-openapi";
import { streamSSE } from "hono/streaming";
import { errorResponse } from "./responses.ts";
import { responseGetCommentsServicesIdStreamSchema } from "../lib/schemas/comments.ts";
import type { CommentSource, CommentTarget, SourceComment } from "../lib/comments/types.ts";

/**
 * 実況コメントの SSE 中継 API。`/api/comments` にマウントする。
 *
 * - GET /services/:id/stream
 *     mirakc のサービス ID (複合 id) を networkId / serviceId に解決し、
 *     対応するコメントソースを束ねて SSE で中継する。イベント:
 *       - sources: 対応ソース ID の配列 (接続直後に 1 回。空配列 = 実況非対応)
 *       - comment: SourceComment の JSON
 *       - ping:    keep-alive
 *
 * ソースは SSE 接続ごとに購読する (上流購読の共有・多重化は将来課題)。
 */

export type CommentsRouteDeps = {
  /** mirakc の Web API ベース URL。undefined (MIRAKC_URL 未設定) なら 503。 */
  mirakcApiUrl: string | undefined;
  /** 利用するコメントソース。対応可否は各ソースの subscribe が判定する。 */
  sources: CommentSource[];
  fetchFn?: typeof fetch;
  /** keep-alive (ping) の送信間隔 (ms)。既定 30 秒。 */
  keepAliveMs?: number;
};

const getResponses = {
  200: {
    description: [
      "Server-Sent Events のストリーム。接続中に次のイベントを送る。",
      "",
      "- `sources`: 対応する取得元 id の JSON 配列 (`string[]`)。接続直後に 1 回だけ送る。空配列は実況非対応を表す。",
      "- `comment`: コメント 1 件の JSON。`id`/`source`/`at` (epoch ミリ秒)/`text`/`author` (匿名は省略) を持つ。",
      "- `ping`: keep-alive。data は空文字。",
      "",
    ].join("\n"),
    content: {
      "text/event-stream": { schema: resolver(responseGetCommentsServicesIdStreamSchema) },
    },
  },
  400: errorResponse("サービス id が不正な場合。", "invalid service id"),
  404: errorResponse("対象のサービスが存在しない場合。", "service not found"),
  503: errorResponse("MIRAKC_URL が未設定の場合。", "MIRAKC_URL is not set"),
};

// 戻り値の型は書かない。`: Hono` と書くと AppType の route 型が空になる。
export function createCommentsRoutes(deps: CommentsRouteDeps) {
  const fetchFn = deps.fetchFn ?? fetch;
  const keepAliveMs = deps.keepAliveMs ?? 30_000;

  return new Hono().get(
    "/services/:id/stream",
    describeRoute({
      operationId: "getApiCommentsServicesIdStream",
      summary: "実況コメントの SSE 中継。",
      description:
        "指定したサービスの実況コメントを Server-Sent Events で中継する。\n\n取得元 (ニコ生/NX-Jikkyo) のコメントサーバーは CORS によりブラウザから直結できないため、アプリサーバが購読して中継する。取得元のチャンネル ID は設定 (`/live-comment-settings`) と組み込み対照表から解決する。接続が切れると購読を停止する。",
      tags: ["comments"],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          description: "mirakc の複合サービス id。",
          schema: { type: "string" },
          example: "3273601024",
        },
      ],
      responses: getResponses,
    }),
    async (c) => {
      if (deps.mirakcApiUrl === undefined) {
        return c.json({ error: "MIRAKC_URL is not set" }, 503);
      }
      const id = Number(c.req.param("id"));
      if (!Number.isSafeInteger(id)) {
        return c.json({ error: "invalid service id" }, 400);
      }

      const res = await fetchFn(`${deps.mirakcApiUrl}/services/${id}`);
      if (!res.ok) {
        await res.body?.cancel();
        return c.json({ error: "service not found" }, 404);
      }
      const service: {
        networkId: number;
        serviceId: number;
        name?: string;
        channel?: { channel?: string };
      } = await res.json();
      const target: CommentTarget = {
        id,
        networkId: service.networkId,
        serviceId: service.serviceId,
        channel: service.channel?.channel,
        serviceName: service.name,
      };

      const abort = new AbortController();
      const subscriptions = (
        await Promise.all(
          deps.sources.map(async (source) => ({
            source,
            comments: await source.subscribe(target, { signal: abort.signal }),
          })),
        )
      ).filter(
        (
          subscription,
        ): subscription is {
          source: CommentSource;
          comments: AsyncIterable<SourceComment>;
        } => subscription.comments !== null,
      );

      return streamSSE(c, async (stream) => {
        stream.onAbort(() => abort.abort());

        // 対応ソースの一覧。client は空配列で「実況非対応」と判定して切断する。
        await stream.writeSSE({
          event: "sources",
          data: JSON.stringify(subscriptions.map((subscription) => subscription.source.id)),
        });

        const keepAlive = setInterval(() => {
          stream.writeSSE({ event: "ping", data: "" }).catch(() => {
            // 切断済みなら onAbort 側で後始末される。
          });
        }, keepAliveMs);

        try {
          // 各ソースを並行で中継する。ソースは abort まで終わらないため、
          // 実質クライアント切断までこの Promise は解決しない。
          await Promise.all(
            subscriptions.map(async ({ source, comments }) => {
              try {
                for await (const comment of comments) {
                  await stream.writeSSE({
                    event: "comment",
                    data: JSON.stringify(comment),
                  });
                }
              } catch (e) {
                if (!abort.signal.aborted) {
                  console.error(`[comments] source ${source.id} failed:`, e);
                }
              }
            }),
          );
        } finally {
          clearInterval(keepAlive);
          abort.abort();
        }
      });
    },
  );
}
