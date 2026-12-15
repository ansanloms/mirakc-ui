import { Hono } from "hono";
import { describeRoute, resolver } from "hono-openapi";
import * as v from "valibot";
import { audioBitrate, bitrateToBps, detectVideoEncoder, qualitySettings } from "../lib/encoder.ts";
import { pipeStderr, spawnPiped, terminate, type PipedProcess } from "../lib/child-process.ts";
import { defaultQuality, normalizeQuality, type Quality } from "../lib/quality.ts";
import {
  audioTrackSchema,
  enumQualitySchema,
  enumRawSchema,
  responseGetTranscodeServicesIdSchema,
} from "../lib/schemas/transcode.ts";
import { responseErrorPlainSchema } from "../lib/schemas/common.ts";
import { plainText } from "./responses.ts";
import { parseServiceId, serviceIdParam } from "./service-id.ts";
import { buildTranscodeArgs } from "./transcode-args.ts";

/** URL の構文エラーの要約。入力値 (認証情報を含みうる) を持つ例外オブジェクトはログに渡さない。 */
function urlErrorSummary(e: unknown): string {
  const code = (e as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : "invalid URL";
}

/** 200 の応答のヘッダ。HEAD の応答も同じ値を返す。 */
const STREAM_RESPONSE_HEADERS = {
  "Content-Type": "video/mp2t",
  "Cache-Control": "no-cache",
};

/** body のキューにためる映像と音声の秒数。 */
const RESPONSE_BODY_QUEUE_SECONDS = 4;

/**
 * Response body のキューの上限 (バイト)。client の読み取りが短く滞っても背圧を
 * ffmpeg・mirakc まで届かせないための余裕で、body のキューだけの上限である。
 * ffmpeg の stdout の stream・Node の読み取りバッファ・パイプ・HTTP の送信バッファは別に持つ。
 * 視聴中の画質の映像 (qualitySettings) と音声 (audioBitrate) のビットレート合計の
 * RESPONSE_BODY_QUEUE_SECONDS 秒分。画質が低いほど、client が滞った後の遅れが小さくなる。
 */
export function responseBodyHighWaterMark(quality: Quality): number {
  const bitsPerSecond = bitrateToBps(qualitySettings[quality].bitrate) + bitrateToBps(audioBitrate);
  return Math.ceil((bitsPerSecond / 8) * RESPONSE_BODY_QUEUE_SECONDS);
}

export type TranscodeRouteDeps = {
  /** mirakc の Web API ベース URL。undefined (MIRAKC_URL 未設定) なら 503。 */
  mirakcApiUrl: string | undefined;
  /** 既定は server/lib/encoder.ts の実装。 */
  detectVideoEncoder?: typeof detectVideoEncoder;
  /** 既定は globalThis.fetch。 */
  fetchFn?: typeof fetch;
  /** 既定は server/lib/child-process.ts の spawnPiped。 */
  spawnPiped?: (command: string, args: string[]) => PipedProcess;
};

/**
 * ライブ視聴のトランスコード配信 (A 方式, #11)。mirakc のサービスストリーム →
 * tsreadex (字幕・音声整形) → ffmpeg (H.264 / AAC 再エンコード) → MPEG-TS を
 * チャンク応答する。`app.route("/api/transcode", createTranscodeRoutes(deps))` でマウントする。
 *
 * 旧構成の routes/api/transcode/services/[id].ts と等価。Fresh の ctx 依存
 * (params / searchParams / req.signal) を Hono の Context に置き換えてある。
 */
// 戻り値の型を書かない (AppType の route 型を保つため)。
export function createTranscodeRoutes(deps: TranscodeRouteDeps) {
  const detect = deps.detectVideoEncoder ?? detectVideoEncoder;
  const spawnChild = deps.spawnPiped ?? spawnPiped;
  return new Hono().get(
    "/services/:id",
    describeRoute({
      operationId: "getApiTranscodeServicesId",
      summary: "トランスコードストリームの取得。",
      description:
        "ライブ視聴向けにサービスのトランスコードストリームを取得する。\n\nmirakc のサービスストリームを tsreadex（字幕・音声整形）と ffmpeg（H.264/AAC への再エンコード）に通し、MPEG-TS をチャンク応答する。レスポンスボディはバイナリストリームのため OpenAPI の型生成・検証の対象外であり、本エンドポイントはインターフェースの記述のみを目的とする。\n\nHEAD は mirakc に問い合わせず、ヘッダーだけを 200 で返す。そのため、サービスが無い場合や mirakc の障害は HEAD では分からない。`MIRAKC_URL` が未設定または不正な場合、サービス id が不正な場合、使えるエンコーダが無い場合は、GET と同じ status を返す。",
      tags: ["transcode"],
      parameters: [
        serviceIdParam,
        {
          in: "query",
          name: "audioTrack",
          required: false,
          description: "音声トラックのインデックス。未指定または不正値は 0。",
          schema: { type: "integer", minimum: 0, default: 0 },
        },
        {
          in: "query",
          name: "quality",
          required: false,
          description: v.getDescription(enumQualitySchema),
          schema: { $ref: "#/components/schemas/EnumQuality", default: defaultQuality },
        },
        {
          in: "query",
          name: "raw",
          required: false,
          description: v.getDescription(enumRawSchema),
          schema: { $ref: "#/components/schemas/EnumRaw" },
        },
      ],
      responses: {
        200: {
          description: "トランスコード済みの MPEG-TS ストリーム (チャンク応答)。",
          content: { "video/mp2t": { schema: resolver(responseGetTranscodeServicesIdSchema) } },
        },
        400: {
          description: "サービス id が不正な場合。",
          content: {
            "text/plain": {
              schema: resolver(responseErrorPlainSchema),
              examples: { invalidId: { value: "invalid service id" } },
            },
          },
        },
        404: {
          description: "mirakc がサービスを見つけられない場合。",
          content: {
            "text/plain": {
              schema: resolver(responseErrorPlainSchema),
              examples: { serviceNotFound: { value: "mirakc responded with 404" } },
            },
          },
        },
        502: {
          description:
            "mirakc の上流ストリームに接続できなかった場合、mirakc が 404 以外の非 OK を返した場合、上流の応答に本文が無い場合、または `MIRAKC_URL` が URL として不正な場合。",
          content: {
            "text/plain": {
              schema: resolver(responseErrorPlainSchema),
              examples: {
                upstreamUnreachable: { value: "Failed to fetch stream from mirakc" },
                upstreamFailed: { value: "mirakc responded with 503" },
              },
            },
          },
        },
        503: {
          description:
            "`MIRAKC_URL` が未設定の場合、または利用可能な H.264 エンコーダーが無い場合。",
          content: {
            "text/plain": {
              schema: resolver(responseErrorPlainSchema),
              examples: {
                noMirakcUrl: { value: "MIRAKC_URL is not set" },
                noEncoder: { value: "No usable H.264 encoder found" },
              },
            },
          },
        },
      },
    }),
    async (c) => {
      const mirakcApiUrl = deps.mirakcApiUrl;
      if (mirakcApiUrl === undefined) {
        return plainText(503, "MIRAKC_URL is not set");
      }
      const id = parseServiceId(c.req.param("id"));
      if (id === null) {
        return plainText(400, "invalid service id");
      }
      const serviceId = String(id);

      const url = new URL(c.req.url);
      const audioTrackParam = url.searchParams.get("audioTrack");
      const audioTrackIndex =
        audioTrackParam !== null &&
        v.is(audioTrackSchema, audioTrackParam) &&
        Number.isSafeInteger(Number(audioTrackParam))
          ? Number(audioTrackParam)
          : 0;

      const quality = normalizeQuality(url.searchParams.get("quality"));
      // 子プロセスを起動する前に求める (投げても子が残らない)。
      const bodyHighWaterMark = responseBodyHighWaterMark(quality);

      const rawMode = url.searchParams.get("raw") === "1";

      const encoder = await detect();
      if (encoder === null) {
        return plainText(503, "No usable H.264 encoder found");
      }

      const args = buildTranscodeArgs({ encoder, quality, audioTrackIndex });

      let streamUrl: URL;
      try {
        streamUrl = new URL(`${mirakcApiUrl}/services/${serviceId}/stream?decode=1`);
      } catch (e) {
        // 設定の誤り。応答は上流の接続失敗と同じ 502 にする。HEAD も同じ設定の誤りを返すよう、HEAD の分岐より前に置く。
        console.error(`[transcode] serviceId=${serviceId} invalid MIRAKC_URL:`, urlErrorSummary(e));
        return plainText(502, "Failed to fetch stream from mirakc");
      }

      // HEAD は GET の handler に回り、Hono は応答の body を読まず cancel もしない。
      // 子プロセスの後始末が走らないので、配信用の ffmpeg・tsreadex は起動せず、上流へも接続せず body 無しで返す。
      // そのため mirakc 側の状態 (サービスが無い・障害) は HEAD では分からない。
      // エンコーダの検出 (probe) は上で GET と同じく走る。
      if (c.req.method === "HEAD") {
        return new Response(null, { status: 200, headers: STREAM_RESPONSE_HEADERS });
      }

      const signal = c.req.raw.signal;
      let mirakcResponse: Response;
      try {
        mirakcResponse = await (deps.fetchFn ?? globalThis.fetch)(streamUrl.toString(), { signal });
      } catch (e) {
        if (signal.aborted) {
          // client の切断による中断。応答は client に届かないので status は何でもよいが、
          // ログとテストで区別できるよう nginx 慣例の 499 (Client Closed Request) にする。
          return new Response(null, { status: 499 });
        }
        console.error(`[transcode] serviceId=${serviceId} upstream fetch failed:`, e);
        return plainText(502, "Failed to fetch stream from mirakc");
      }

      if (!mirakcResponse.ok || !mirakcResponse.body) {
        await mirakcResponse.body?.cancel();
        console.error(
          mirakcResponse.ok
            ? `[transcode] serviceId=${serviceId} upstream response has no body`
            : `[transcode] serviceId=${serviceId} upstream status=${mirakcResponse.status}`,
        );
        // mirakc の 404 はサービスが無いことを指すので 404 のまま返す。それ以外は route 自身の
        // 503・400 と区別できないよう 502 にする。OK なのに body が無い応答も上流の不正な応答。
        const upstreamNotFound = !mirakcResponse.ok && mirakcResponse.status === 404;
        return plainText(
          upstreamNotFound ? 404 : 502,
          mirakcResponse.ok
            ? "Failed to fetch stream from mirakc"
            : `mirakc responded with ${mirakcResponse.status}`,
        );
      }

      // fetch の間に切断済みなら子プロセスを起動しない。この確認から下の abort の
      // 購読までは await を挟まない (挟むと切断を取りこぼす)。
      if (signal.aborted) {
        await mirakcResponse.body.cancel();
        return new Response(null, { status: 499 });
      }

      console.error(
        `[transcode] serviceId=${serviceId} encoder=${encoder} raw=${rawMode} quality=${quality} audioTrack=${audioTrackIndex}`,
      );

      // FFmpeg: 映像を H.264 に、音声を AAC にトランスコード。
      const ffmpegChild = spawnChild("ffmpeg", args.ffmpeg);
      pipeStderr(ffmpegChild.stderr, "[ffmpeg]");

      // NOTE: tsreadex 撤去が確定した場合は以下を削除する。
      //   - Dockerfile の tsreadex-build ステージ
      //   - Dockerfile の COPY --from=tsreadex-build および chmod
      //   - 本ファイルの tsreadexChild spawn と pipeStderr([tsreadex])
      //   - transcode-args.ts の TSREADEX_ARGS と戻り値の tsreadex
      //   - transcode-args.test.ts の tsreadex の検査
      //   - 本ファイルの rawMode 分岐とクエリ読取 (常に raw 相当の経路に)
      //   - ffmpeg 引数は変更不要 (-c:d copy -map 0:d? -ignore_unknown で
      //     字幕 PES を保持)
      let tsreadexChild: PipedProcess | null = null;
      if (!rawMode) {
        // tsreadex: ARIB 字幕周りを整形しつつストリームを安定化。
        tsreadexChild = spawnChild("tsreadex", args.tsreadex);
        pipeStderr(tsreadexChild.stderr, "[tsreadex]");
      }

      const reader = ffmpegChild.stdout.getReader();
      const releaseReader = () => {
        try {
          reader.releaseLock();
        } catch {
          // already released
        }
      };

      // client 切断・子プロセス異常終了・上流切断のいずれでも tsreadex と ffmpeg
      // を確実に SIGTERM → SIGKILL で落とすためのヘルパ。冪等。
      let cleanedUp = false;
      const cleanup = (reason: string) => {
        if (cleanedUp) {
          return;
        }
        cleanedUp = true;
        console.error(`[transcode] cleanup serviceId=${serviceId} reason=${reason}`);
        const killer = terminate(
          [tsreadexChild, ffmpegChild].filter((child) => child !== null),
          3000,
        );
        // 子がすべて終わったら SIGKILL のタイマーは要らない。残すと 3 秒間プロセスを生かす。
        void Promise.all([tsreadexChild?.status, ffmpegChild.status]).then(() => {
          killer.cancel();
        });
      };

      // client がいなくなった経路 (body の cancel・要求の abort) の共通処理。cleanup に加えて
      // ffmpeg の stdout を閉じる。背圧で write() に止まった ffmpeg は SIGTERM で終わらない
      // ことがあり、閉じて書き込みエラー (EPIPE・ECONNRESET) を受けさせる。子の終了・上流パイプの終了では閉じない
      // (残りの出力を流し切るため)。冪等。
      const onClientGone = (reason: string, cancelReason?: unknown) => {
        cleanup(reason);
        return reader.cancel(cancelReason).catch(() => {});
      };

      signal.addEventListener("abort", () => void onClientGone("client abort"), { once: true });

      ffmpegChild.status
        .then((s) => cleanup(`ffmpeg exited code=${s.code ?? s.signal}`))
        .catch(() => {});
      tsreadexChild?.status
        .then((s) => cleanup(`tsreadex exited code=${s.code ?? s.signal}`))
        .catch(() => {});

      if (rawMode) {
        // raw モード: mirakc → ffmpeg → client (tsreadex バイパス)。
        // 字幕 PES は ffmpeg の `-c:d copy -map 0:d?` で MPEG-TS に残り、
        // クライアント側 aribb24.js が PES_PRIVATE_DATA_ARRIVED で拾う。
        mirakcResponse.body.pipeTo(ffmpegChild.stdin).catch(() => {
          cleanup("mirakc -> ffmpeg pipe ended");
        });
      } else {
        mirakcResponse.body.pipeTo(tsreadexChild!.stdin).catch(() => {
          cleanup("mirakc -> tsreadex pipe ended");
        });
        tsreadexChild!.stdout.pipeTo(ffmpegChild.stdin).catch(() => {
          cleanup("tsreadex -> ffmpeg pipe ended");
        });
      }

      // ffmpeg stdout を Response body に流す。pull で 1 回に 1 チャンクだけ読み、
      // キューが上限に達したら ffmpeg の stdout を読み進めない (背圧)。client 側 reader が
      // 途中で cancel した場合にも UnderlyingSource.cancel で cleanup を走らせる。
      let cancelled = false;
      const responseBody = new ReadableStream<Uint8Array>(
        {
          async pull(controller) {
            try {
              const { done, value } = await reader.read();
              // 読み出し中に cancel されると done になる。閉じ済みの stream は触らない。
              if (cancelled) {
                return;
              }
              if (done) {
                releaseReader();
                controller.close();
                return;
              }
              controller.enqueue(value);
            } catch (e) {
              releaseReader();
              if (!cancelled) {
                cleanup("ffmpeg stdout error");
                controller.error(e);
              }
            }
          },
          cancel(reason) {
            cancelled = true;
            return onClientGone("response body cancel", reason);
          },
        },
        new ByteLengthQueuingStrategy({ highWaterMark: bodyHighWaterMark }),
      );

      return new Response(responseBody, {
        status: 200,
        headers: STREAM_RESPONSE_HEADERS,
      });
    },
  );
}
