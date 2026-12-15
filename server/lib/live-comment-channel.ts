/**
 * 実況コメントの取得元ごとのチャンネル ID 解決。購読のたびに `listMappings` で
 * 設定 (/settings) を読むため、保存後の反映に再起動は不要。
 * 対象チャンネル (MirakurunChannel.channel) に一致する有効なエントリから
 * 取得元の channelId を引く。未登録なら null = 実況非対応。同一チャンネルが
 * 複数エントリに登録されていてもよく、取得元ごとに最初の有効な割り当てを使う。
 */

import type { CommentTarget } from "./comments/types.ts";
import type { LiveCommentMapping, LiveCommentSourceId } from "./live-comment-settings.ts";

export function createChannelIdResolver(deps: {
  listMappings: () => Promise<LiveCommentMapping[]>;
}) {
  return (source: LiveCommentSourceId) =>
    async (target: CommentTarget): Promise<string | null> => {
      if (target.channel === undefined) {
        return null;
      }
      for (const mapping of await deps.listMappings()) {
        if (!mapping.enabled || mapping.channel !== target.channel) {
          continue;
        }
        const assignment = mapping.assignments.find((a) => a.source === source);
        if (assignment !== undefined) {
          return assignment.channelId;
        }
      }
      return null;
    };
}
