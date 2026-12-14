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
 * 同じコメントが 2 件並ぶ。地域を増やすときは LIVE_COMMENT_DEFAULT_REGIONS に
 * 取得元ごとの要素を足す。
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

export const LIVE_COMMENT_DEFAULT_REGIONS: LiveCommentDefaultRegion[] = [
  {
    id: "kanto-nicolive",
    label: "関東 (ニコ生)",
    mappings: [
      { channel: "27", assignments: [{ source: "nicolive", channelId: "ch2646436" }] }, // NHK総合
      { channel: "26", assignments: [{ source: "nicolive", channelId: "ch2646437" }] }, // NHK Eテレ
      { channel: "25", assignments: [{ source: "nicolive", channelId: "ch2646438" }] }, // 日本テレビ
      { channel: "24", assignments: [{ source: "nicolive", channelId: "ch2646439" }] }, // テレビ朝日
      { channel: "22", assignments: [{ source: "nicolive", channelId: "ch2646440" }] }, // TBS
      { channel: "23", assignments: [{ source: "nicolive", channelId: "ch2646441" }] }, // テレビ東京
      { channel: "21", assignments: [{ source: "nicolive", channelId: "ch2646442" }] }, // フジテレビ
      { channel: "16", assignments: [{ source: "nicolive", channelId: "ch2646485" }] }, // TOKYO MX
      { channel: "BS15_0", assignments: [{ source: "nicolive", channelId: "ch2647992" }] }, // NHK BS
    ],
  },
  {
    id: "kanto-nx-jikkyo",
    label: "関東 (NX-Jikkyo)",
    mappings: [
      { channel: "27", assignments: [{ source: "nx-jikkyo", channelId: "jk1" }] }, // NHK総合
      { channel: "26", assignments: [{ source: "nx-jikkyo", channelId: "jk2" }] }, // NHK Eテレ
      { channel: "25", assignments: [{ source: "nx-jikkyo", channelId: "jk4" }] }, // 日本テレビ
      { channel: "24", assignments: [{ source: "nx-jikkyo", channelId: "jk5" }] }, // テレビ朝日
      { channel: "22", assignments: [{ source: "nx-jikkyo", channelId: "jk6" }] }, // TBS
      { channel: "23", assignments: [{ source: "nx-jikkyo", channelId: "jk7" }] }, // テレビ東京
      { channel: "21", assignments: [{ source: "nx-jikkyo", channelId: "jk8" }] }, // フジテレビ
      { channel: "16", assignments: [{ source: "nx-jikkyo", channelId: "jk9" }] }, // TOKYO MX
      { channel: "BS15_0", assignments: [{ source: "nx-jikkyo", channelId: "jk101" }] }, // NHK BS
    ],
  },
];
