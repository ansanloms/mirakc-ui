/**
 * 実況連携設定の地域別デフォルトデータ。
 *
 * `/settings/live-comments` の「デフォルト設定を登録」で、選択した地域の割り当てを
 * 一括登録する元データ。`channel` は `MirakurunChannel.channel`(地上波は物理ch番号、
 * BS は `BS<TP>_<slot>`)で、地域・チューナ構成に依存する。登録時は mirakc に実在する
 * channel だけを対象にし、存在しないもの(未設定の放送波等)は無視する。
 *
 * 値の出典:
 * - 物理ch 24..27 / BS15_0 ... 本リポジトリの client/lib/fixtures.ts
 * - 物理ch 16 / 21..23 ... 東京スカイツリーの地上デジタル割当(関東広域)
 * - nx-jikkyo(jk番号) ... ニコニコ実況 / NX-Jikkyo の実況チャンネル番号
 * - nicolive(ch番号) ... 本家ニコニコ実況のニコニコチャンネル ID
 *   (旧 server/lib/comments/jikkyo.ts の NICOLIVE_CHANNEL_ID_OF より)
 *
 * 地域は取得元ごとに分ける。両方を登録すると、取得元をまたぐ重複排除が無いため
 * 同じコメントが 2 件並ぶ。地域を増やすときは、局の表(KANTO_STATIONS 相当)を足し、
 * そこから取得元ごとの地域を作って LIVE_COMMENT_DEFAULT_REGIONS に並べる。
 */
import type { LiveCommentSourceId } from "../../../server/lib/live-comment-settings.ts";

/** デフォルトの 1 チャンネル分の割り当て(id / createdAt を持たない入力相当)。 */
export type LiveCommentDefaultMapping = {
  /** 対象チャンネル(MirakurunChannel.channel)。 */
  channel: string;
  /** 取得元ごとの実況チャンネル ID。 */
  assignments: { source: LiveCommentSourceId; channelId: string }[];
};

/** 地域ごとのデフォルト。select の選択肢になる。 */
export type LiveCommentDefaultRegion = {
  /** 地域の識別子。 */
  id: string;
  /** select に出す表示名。 */
  label: string;
  /** その地域の割り当て一覧。 */
  mappings: LiveCommentDefaultMapping[];
};

/** 関東の局の表。[channel, ニコ生の ID, NX-Jikkyo の ID]。 */
const KANTO_STATIONS: [channel: string, nicolive: string, nxJikkyo: string][] = [
  ["27", "ch2646436", "jk1"], // NHK総合
  ["26", "ch2646437", "jk2"], // NHK Eテレ
  ["25", "ch2646438", "jk4"], // 日本テレビ
  ["24", "ch2646439", "jk5"], // テレビ朝日
  ["22", "ch2646440", "jk6"], // TBS
  ["23", "ch2646441", "jk7"], // テレビ東京
  ["21", "ch2646442", "jk8"], // フジテレビ
  ["16", "ch2646485", "jk9"], // TOKYO MX
  ["BS15_0", "ch2647992", "jk101"], // NHK BS
];

export const LIVE_COMMENT_DEFAULT_REGIONS: LiveCommentDefaultRegion[] = [
  {
    id: "kanto-nicolive",
    label: "関東 (ニコ生)",
    mappings: KANTO_STATIONS.map(([channel, nicolive]) => ({
      channel,
      assignments: [{ source: "nicolive", channelId: nicolive }],
    })),
  },
  {
    id: "kanto-nx-jikkyo",
    label: "関東 (NX-Jikkyo)",
    mappings: KANTO_STATIONS.map(([channel, , nxJikkyo]) => ({
      channel,
      assignments: [{ source: "nx-jikkyo", channelId: nxJikkyo }],
    })),
  },
];
