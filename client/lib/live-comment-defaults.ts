/**
 * デフォルト割り当ての一括登録プラン。データ (client/assets/datas) と mirakc に
 * 存在する channel から「追加(POST)する分 / 無視(skip)する分」を決める純粋ロジック。
 * IO (実際の add) は route 側が実行する。テスト可能性のため分離する。
 *
 * 既存の設定は見ない。デフォルトは常に「既存とは別の新規エントリ」として追加する
 * (上書きしない)。同一チャンネルが二重に並んでもよく、コメント取得側で uniq する
 * 想定。これにより enable を切り替えて既存 / デフォルトを素早く使い分けられる。
 *
 * 地域別のデフォルトデータは `/settings/live-comments` の「デフォルト設定を登録」で、
 * 選択した地域の割り当てを一括登録する元データ。`channel` は
 * `MirakurunChannel.channel`(地上波は物理ch番号、BS は `BS<TP>_<slot>`)で、
 * 地域・チューナ構成に依存する。登録時は mirakc に実在する channel だけを対象にし、
 * 存在しないもの(未設定の放送波等)は無視する。
 *
 * 値の出典:
 * - 物理ch 24..27 / BS15_0 ... 本リポジトリの client/lib/fixtures.ts
 * - 物理ch 16 / 21..23 ... 東京スカイツリーの地上デジタル割当(関東広域)
 * - nx-jikkyo(jk番号) ... ニコニコ実況 / NX-Jikkyo の実況チャンネル番号
 * - nicolive(ch番号) ... 本家ニコニコ実況のニコニコチャンネル ID
 *   (旧 server/lib/comments/jikkyo.ts の NICOLIVE_CHANNEL_ID_OF より)
 *
 * 地域を増やすときは JSON (`client/assets/datas/live-comment-defaults.json`) に要素を足す。
 */
import * as v from "valibot";
import raw from "../assets/datas/live-comment-defaults.json";
import { liveCommentAssignmentSchema } from "../../server/lib/schemas/live-comment-settings.ts";
import type { LiveCommentMappingInput } from "./api/live-comment-settings.ts";

/** デフォルトの 1 チャンネル分の割り当て(id / createdAt を持たない入力相当)。`name` は局名の注記。 */
const mappingSchema = v.strictObject({
  name: v.string(),
  channel: v.string(),
  assignments: v.array(liveCommentAssignmentSchema),
});

/** 地域ごとのデフォルト。select の選択肢になる。 */
const regionSchema = v.strictObject({
  id: v.string(),
  label: v.string(),
  mappings: v.array(mappingSchema),
});

export type LiveCommentDefaultMapping = v.InferOutput<typeof mappingSchema>;
export type LiveCommentDefaultRegion = v.InferOutput<typeof regionSchema>;

export const LIVE_COMMENT_DEFAULT_REGIONS: LiveCommentDefaultRegion[] = v.parse(
  v.array(regionSchema),
  raw,
);

export type DefaultApplyPlan = {
  /** 追加登録するチャンネル。 */
  adds: LiveCommentMappingInput[];
  /** mirakc に存在せず対象外にした channel。 */
  skipped: string[];
};

/**
 * デフォルトデータの追加登録プランを組む。
 *
 * - mirakc に存在しない channel (existingChannelIds に無い) は skip する
 *   (例: BS を設定していない環境の BS チャンネル)。
 * - 残りはすべて新規追加 (既存設定とは独立)。enabled は常に true。
 */
export function planDefaultApply(
  defaults: LiveCommentDefaultMapping[],
  existingChannelIds: Set<string>,
): DefaultApplyPlan {
  const adds: LiveCommentMappingInput[] = [];
  const skipped: string[] = [];

  for (const def of defaults) {
    if (!existingChannelIds.has(def.channel)) {
      skipped.push(def.channel);
      continue;
    }
    adds.push({
      channel: def.channel,
      assignments: def.assignments.map((a) => ({ ...a })),
      enabled: true,
    });
  }

  return { adds, skipped };
}
