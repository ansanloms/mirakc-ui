/**
 * キーワード自動録画ルールの型・バリデーション・一致判定。
 *
 * ランタイム固有の API に依存しない純粋モジュールで、server (録画ジョブ・API) と
 * client (一致プレビュー・件数表示) の両方から runtime import される
 * (server/lib/quality.ts と同じ共有パターン)。永続化は
 * server/store/keyword-rules.ts (SQLite) が担う。
 */
import * as v from "valibot";
import { issueMessage } from "./schemas/common.ts";
import {
  keywordRuleInputSchema,
  keywordRuleSchema,
  storedKeywordRuleSchema,
  toInstant,
} from "./schemas/keyword-rules.ts";

/**
 * キーワード自動録画のルール。schemas/keyword-rules.ts の valibot スキーマを
 * 型の単一ソースとする。
 * (id / keyword / channels / genres / enabled / createdAt を持ち、
 * from / to は任意。)
 */
export type KeywordRule = v.InferOutput<typeof keywordRuleSchema>;

/** ルールの登録・更新入力 (id / createdAt を除く)。 */
export type KeywordRuleInput = Omit<KeywordRule, "id" | "createdAt">;

/** 一致判定の対象となる番組情報 (MirakurunProgram のサブセット)。 */
export type KeywordRuleTarget = {
  name?: string | null;

  /** 開始時刻 (epoch ms)。期間条件のローカル日付判定に使う。 */
  startAt: number;

  /** 番組が属するチャンネル (MirakurunChannel.channel)。サービスから解決する。 */
  channelId?: string;

  /** ジャンルの ARIB lv1 コード一覧。 */
  genres: number[];
};

/**
 * KV から読み戻した値が KeywordRule か。型の単一ソースである valibot スキーマで
 * 検証し (id の uuid と from / to の date-time も見る)、さらに from / to が在れば
 * Temporal で解釈できることまで見る。スキーマの date-time は正規表現だけの検査で、
 * 実在しない日付等を通すため。解釈できない値を残すと matchesKeywordRule が期間の
 * 判定を飛ばし、全期間の番組に一致する。読み戻しは寛容で、未知キーを許す。
 * undefined 値のキーは optional として通る。
 * keyword の非空と from <= to は入力スキーマ (keywordRuleInputSchema) の責務で、
 * ここでは見ない。
 */
export function isKeywordRule(value: unknown): value is KeywordRule {
  if (!v.is(storedKeywordRuleSchema, value)) {
    return false;
  }
  for (const dt of [value.from, value.to]) {
    if (dt !== undefined && toInstant(dt) === null) {
      return false;
    }
  }
  return true;
}

export type ParseResult = { ok: true; input: KeywordRuleInput } | { ok: false; error: string };

/** API 入力を入力スキーマ (schemas/keyword-rules.ts) で検証する。keyword は trim 済みになる。 */
export function parseKeywordRuleInput(value: unknown): ParseResult {
  const parsed = v.safeParse(keywordRuleInputSchema, value);
  if (!parsed.success) {
    return { ok: false, error: issueMessage(parsed.issues) };
  }
  const { keyword, from, to, channels, genres, enabled } = parsed.output;
  return { ok: true, input: { keyword, from, to, channels, genres, enabled } };
}

/**
 * 番組がルールに一致するか。enabled は見ない (編集モーダルのプレビューが
 * 下書きルールで使うため)。有効ルールだけに適用するのは呼び出し側の責務。
 *
 * - キーワード: 番組名の部分一致 (大文字小文字無視)。名前なしは不一致
 * - 期間: 開始時刻 (瞬間) が from / to の RFC 3339 日時の範囲内 (両端含む)。
 *   from / to はタイムゾーン付きの絶対時刻なので瞬間どうしで比較する
 * - channels / genres: 空は無条件、指定時は一致 (genres は交差) を要求。
 *   channels は番組の属するチャンネル (MirakurunChannel.channel) で判定するため、
 *   チャンネル配下の全サービスを横断して対象になる
 */
export function matchesKeywordRule(
  rule: Pick<KeywordRule, "keyword" | "from" | "to" | "channels" | "genres">,
  target: KeywordRuleTarget,
): boolean {
  if (!target.name?.toLowerCase().includes(rule.keyword.toLowerCase())) {
    return false;
  }

  if (rule.from !== undefined) {
    const from = toInstant(rule.from);
    if (from !== null && target.startAt < from.epochMilliseconds) {
      return false;
    }
  }
  if (rule.to !== undefined) {
    const to = toInstant(rule.to);
    if (to !== null && target.startAt > to.epochMilliseconds) {
      return false;
    }
  }

  if (rule.channels.length > 0) {
    if (target.channelId === undefined || !rule.channels.includes(target.channelId)) {
      return false;
    }
  }

  if (rule.genres.length > 0) {
    if (!target.genres.some((lv1) => rule.genres.includes(lv1))) {
      return false;
    }
  }

  return true;
}
