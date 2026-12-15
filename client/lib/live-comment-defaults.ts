/**
 * デフォルト割り当ての一括登録プラン。データ (client/assets/datas) と mirakc に
 * 存在する channel から「追加(POST)する分 / 無視(skip)する分」を決める純粋ロジック。
 * IO (実際の add) は route 側が実行する。テスト可能性のため分離する。
 *
 * 登録済みの対応と同じ (channel, source, channelId) は追加しない。取得元や ID が違えば
 * 足す。コメント解決側 (server/main.ts の resolveChannelId) が、取得元ごとに最初の
 * 有効な割り当てだけを使うので、違う ID を足しても enable の切り替えで使い分けられる。
 */
import type { LiveCommentDefaultMapping } from "../assets/datas/live-comment-defaults.ts";
import type { LiveCommentMapping, LiveCommentMappingInput } from "./api/live-comment-settings.ts";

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
 * - 存在する channel は、registered (登録済み) の同じ channel が持つ
 *   (source, channelId) と一致する割り当てを除く。enabled が false の登録済みも数える。
 *   無効にしただけの対応を、再び足さないため。
 * - 除いて空になった channel は、adds にも skipped にも入れない (対応済み)。
 * - 残りは新規追加。enabled は常に true。
 */
export function planDefaultApply(
  defaults: LiveCommentDefaultMapping[],
  existingChannelIds: Set<string>,
  registered: readonly Pick<LiveCommentMapping, "channel" | "assignments">[],
): DefaultApplyPlan {
  const adds: LiveCommentMappingInput[] = [];
  const skipped: string[] = [];

  for (const def of defaults) {
    if (!existingChannelIds.has(def.channel)) {
      skipped.push(def.channel);
      continue;
    }
    const taken = new Set(
      registered
        .filter((m) => m.channel === def.channel)
        .flatMap((m) => m.assignments.map((a) => `${a.source}:${a.channelId}`)),
    );
    const assignments = def.assignments
      .filter((a) => !taken.has(`${a.source}:${a.channelId}`))
      .map((a) => ({ ...a }));
    if (assignments.length === 0) {
      continue;
    }
    adds.push({ channel: def.channel, assignments, enabled: true });
  }

  return { adds, skipped };
}
