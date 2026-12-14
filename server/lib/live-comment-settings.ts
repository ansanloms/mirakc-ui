/**
 * 実況連携設定 (チャンネル → 取得元の実況チャンネル ID 割り当て) の型と検証。
 * ランタイム固有の API に依存しない純粋モジュールで、server (API・各コメントソースの解決) と
 * client (設定フォームの検証・候補表示) の両方から runtime import される
 * (server/lib/keyword-rules.ts と同じ共有パターン)。永続化は
 * server/store/live-comment-settings.ts (SQLite) が担う。
 *
 * 型は schemas/live-comment-settings.ts の valibot スキーマを単一ソースとする。
 * 入力の検証 (型・必須・enum・channel の非空・取得元ごとのチャンネル ID 形式・
 * エントリ内の割り当て重複) は入力スキーマが担う。チャンネル単位の重複は
 * 検査しない。同一 channel を複数エントリに登録でき、どれを使うかはコメント
 * 解決側 (server/main.ts の resolveChannelId) が決める。
 *
 * 取得元 (source) ごとに ID 形式が違う:
 *   - nicolive  : ニコ生チャンネル ID "ch2646436" (watch URL 末尾)
 *   - nx-jikkyo : 実況チャンネル番号 "jk1"
 */
import * as v from "valibot";
import { issueMessage } from "./schemas/common.ts";
import {
  duplicateAssignments,
  isValidChannelId,
  LIVE_COMMENT_SOURCE_IDS,
  type LiveCommentSourceId,
  liveCommentAssignmentSchema,
  liveCommentMappingInputSchema,
  liveCommentMappingSchema,
  storedLiveCommentMappingSchema,
} from "./schemas/live-comment-settings.ts";

export { duplicateAssignments, isValidChannelId, LIVE_COMMENT_SOURCE_IDS };
export type { LiveCommentSourceId };

/** 1 件の割り当て: 取得元 + その取得元での実況チャンネル ID。 */
export type LiveCommentAssignment = v.InferOutput<typeof liveCommentAssignmentSchema>;

/** 1 チャンネル分の割り当て (id / createdAt を含む保存形)。 */
export type LiveCommentMapping = v.InferOutput<typeof liveCommentMappingSchema>;

/** 割り当ての登録・更新入力 (id / createdAt を除く)。 */
export type LiveCommentMappingInput = v.InferOutput<typeof liveCommentMappingInputSchema>;

/**
 * KV から読み戻した値が LiveCommentMapping か。型の単一ソースである valibot
 * スキーマで検証する (id の uuid も担保される)。読み戻しは寛容で、未知キーを許す。
 * channel の非空・ID 形式・重複は入力スキーマの責務で、
 * ここでは見ない。
 */
export function isLiveCommentMapping(value: unknown): value is LiveCommentMapping {
  return v.is(storedLiveCommentMappingSchema, value);
}

export type ParseResult =
  | { ok: true; input: LiveCommentMappingInput }
  | { ok: false; error: string };

/**
 * API 入力を入力スキーマ (schemas/live-comment-settings.ts) で検証する。channel と
 * 割り当ての ID は trim 済みになる。
 */
export function parseLiveCommentMappingInput(value: unknown): ParseResult {
  const parsed = v.safeParse(liveCommentMappingInputSchema, value);
  if (!parsed.success) {
    return { ok: false, error: issueMessage(parsed.issues) };
  }
  return { ok: true, input: parsed.output };
}
