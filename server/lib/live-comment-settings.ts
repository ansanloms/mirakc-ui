/**
 * 実況連携設定 (チャンネル → 取得元の実況チャンネル ID 割り当て) の型と検証。
 * ランタイム固有の API に依存しない純粋モジュールで、server (API・各コメントソースの解決) と
 * client (設定フォームの検証・候補表示) の両方から runtime import される
 * (server/lib/keyword-rules.ts と同じ共有パターン)。永続化は
 * server/store/live-comment-settings.ts (SQLite) が担う。
 *
 * 型は schemas/live-comment-settings.ts の valibot スキーマを単一ソースとする。
 * 構造 (型・必須・配列要素・enum) は valibot の検証が担い、スキーマに表現できない
 * 相関チェック (channel の非空、取得元ごとのチャンネル ID 形式、エントリ内の
 * 割り当て重複) はこのモジュールの refine 関数に残す。チャンネル単位の重複は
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
  LIVE_COMMENT_SOURCE_IDS,
  liveCommentAssignmentSchema,
  liveCommentMappingInputSchema,
  liveCommentMappingSchema,
  storedLiveCommentMappingSchema,
} from "./schemas/live-comment-settings.ts";

export { LIVE_COMMENT_SOURCE_IDS };

export type LiveCommentSourceId = (typeof LIVE_COMMENT_SOURCE_IDS)[number];

/** 1 件の割り当て: 取得元 + その取得元での実況チャンネル ID。 */
export type LiveCommentAssignment = v.InferOutput<typeof liveCommentAssignmentSchema>;

/** 1 チャンネル分の割り当て (id / createdAt を含む保存形)。 */
export type LiveCommentMapping = v.InferOutput<typeof liveCommentMappingSchema>;

/** 割り当ての登録・更新入力 (id / createdAt を除く)。 */
export type LiveCommentMappingInput = v.InferOutput<typeof liveCommentMappingInputSchema>;

/** 取得元ごとのチャンネル ID 形式。 */
const ID_PATTERN: Record<LiveCommentSourceId, RegExp> = {
  nicolive: /^ch\d+$/,
  "nx-jikkyo": /^jk\d+$/,
};

export function isValidChannelId(source: LiveCommentSourceId, value: string): boolean {
  return ID_PATTERN[source].test(value);
}

/**
 * KV から読み戻した値が LiveCommentMapping か。型の単一ソースである valibot
 * スキーマで検証する (id の uuid も担保される)。読み戻しは寛容で、未知キーを許す。
 * channel の非空・ID 形式・重複は入力側 (refineLiveCommentMappingInput) の責務で、
 * ここでは見ない。
 */
export function isLiveCommentMapping(value: unknown): value is LiveCommentMapping {
  return v.is(storedLiveCommentMappingSchema, value);
}

export type ParseResult =
  | { ok: true; input: LiveCommentMappingInput }
  | { ok: false; error: string };

/**
 * 構造検証済みの入力を正規化する。channel の trim と空チェック、各割り当ての
 * ID 形式 (取得元ごと)、エントリ内の (取得元, ID) 重複は、スキーマに表現できない
 * ためここで行う。割り当ては enabled に関わらず ID 形式を検証する (停止中の
 * エントリも有効な ID を持つ)。
 */
export function refineLiveCommentMappingInput(
  value: v.InferOutput<typeof liveCommentMappingInputSchema>,
): ParseResult {
  const channel = value.channel.trim();
  if (channel === "") {
    return { ok: false, error: "channel must be a non-empty string" };
  }

  const assignments: LiveCommentAssignment[] = [];
  const seen = new Set<string>();
  for (const { source, channelId } of value.assignments) {
    const id = channelId.trim();
    if (!isValidChannelId(source, id)) {
      return { ok: false, error: `invalid channel id for ${source}: ${id}` };
    }
    const key = `${source}:${id}`;
    if (seen.has(key)) {
      return { ok: false, error: `duplicate assignment for ${source}: ${id}` };
    }
    seen.add(key);
    assignments.push({ source, channelId: id });
  }

  return {
    ok: true,
    input: { channel, assignments, enabled: value.enabled },
  };
}

/**
 * API 入力を valibot スキーマ (schemas/live-comment-settings.ts) で構造検証し、
 * refineLiveCommentMappingInput で正規化する。
 */
export function parseLiveCommentMappingInput(value: unknown): ParseResult {
  const parsed = v.safeParse(liveCommentMappingInputSchema, value);
  if (!parsed.success) {
    return { ok: false, error: issueMessage(parsed.issues) };
  }
  return refineLiveCommentMappingInput(parsed.output);
}
