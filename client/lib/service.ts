import type { components } from "./api/schema.d.ts";
import { t } from "../locales/i18n.ts";

type Service = components["schemas"]["MirakurunService"];
type Program = components["schemas"]["MirakurunProgram"];
type Channel = components["schemas"]["MirakurunChannel"];

/**
 * URL の ?program= を番組の id (0 以上の安全な整数) として読む。数値か、数字だけの文字列を受ける。
 * 16 進・指数・符号・空白は受けない。
 * 文字列のまま持つと Router が URL に引用符を付けて書くため、number で持つ。
 */
export function parseProgramId(value: unknown): number | undefined {
  let n: number;
  if (typeof value === "number") {
    n = value;
  } else if (typeof value === "string" && /^[0-9]+$/.test(value)) {
    n = Number(value);
  } else {
    return undefined;
  }
  return Number.isSafeInteger(n) && n >= 0 ? n : undefined;
}

/** 番組の属するサービス (channel) を networkId / serviceId で引く。 */
export function serviceOfProgram(services: Service[], program: Program): Service | undefined {
  return services.find(
    (service) => service.networkId === program.networkId && service.serviceId === program.serviceId,
  );
}

/** 放送波（channel type）の識別子。mirakc API の ChannelType を再エクスポートする。 */
export type ChannelType = components["schemas"]["ChannelType"];

/**
 * キーワード録画のチャンネル選択・表示で扱う 1 チャンネル。`id` は
 * `MirakurunChannel.channel`、ルールの保存値かつ番組との一致判定キーになる。
 * `services` は配下のフルサービス (バッジの番号・色に必要)。
 */
export type ChannelGroup = {
  /** チャンネル id (MirakurunChannel.channel)。 */
  id: string;
  /** 放送波。 */
  type: ChannelType;
  /** 放送局名 (MirakurunChannel.name)。 */
  name: string;
  /** 配下のサービス。横断録画の対象でありバッジ表示の素。 */
  services: Service[];
};

/**
 * `/channels` (MirakurunChannel[]) を、配下サービスをフル Service に解決した
 * ChannelGroup[] にする。MirakurunChannel.services は番号・色の導出に必要な
 * remoteControlKeyId 等を持たないため、`/services` と (networkId, serviceId)
 * で突き合わせてフル Service に置き換える。解決できないサービスは除く。
 */
export function buildChannelGroups(channels: Channel[], services: Service[]): ChannelGroup[] {
  const byKey = new Map(
    services.map((service) => [`${service.networkId}:${service.serviceId}`, service]),
  );
  return sortChannelGroups(
    channels.map((channel) => ({
      id: channel.channel,
      type: channel.type,
      name: channel.name,
      services: channel.services
        .map((s) => byKey.get(`${s.networkId}:${s.serviceId}`))
        .filter((service): service is Service => service !== undefined),
    })),
  );
}

/**
 * 番組表 / 視聴ページのタブで扱う channel type。`channel.type` でサービスを束ねる。
 * mirakc の ChannelType 全 4 種 (GR / BS / CS / SKY) を対象にする。
 */
export const CHANNEL_TYPES: ChannelType[] = ["GR", "BS", "CS", "SKY"];

/** 文字列が channel type かどうか。 */
export function isChannelType(value: string): value is ChannelType {
  return (CHANNEL_TYPES as readonly string[]).includes(value);
}

/** 既定の channel type。リスト先頭を採用する (番組表の redirect 先など)。 */
export const DEFAULT_CHANNEL_TYPE: ChannelType = CHANNEL_TYPES[0];

/** channel type の表示ラベル。文字列は locales（program.channelType）で管理する。 */
export function channelTypeLabel(id: ChannelType): string {
  return t(`program.channelType.${id}`);
}

/**
 * ch バッジに出す番号。リモコン番号を優先し、無いか 0 なら serviceId。
 * 0 は番号なしの扱い (BS/CS は 0 が来うる) なので、?? ではなく || で落とす。
 */
export function serviceNumber(service: Service): number {
  return service.remoteControlKeyId || service.serviceId;
}

/** 選局番号の昇順、同値なら serviceId、次に networkId の昇順。 */
function compareServices(a: Service, b: Service): number {
  return (
    serviceNumber(a) - serviceNumber(b) || a.serviceId - b.serviceId || a.networkId - b.networkId
  );
}

/** サービスを選局番号順に並べた新しい配列を返す (入力は書き換えない)。 */
export function sortServices(services: Service[]): Service[] {
  return [...services].sort(compareServices);
}

/**
 * チャンネルグループを、配下のサービスの最小 (選局番号順) で並べた新しい配列を
 * 返す (入力は書き換えない)。サービスを持たないグループは末尾に置く。
 */
export function sortChannelGroups(groups: ChannelGroup[]): ChannelGroup[] {
  const head = (group: ChannelGroup): Service | undefined => sortServices(group.services)[0];
  return groups
    .map((group) => ({ group, head: head(group) }))
    .sort((a, b) => {
      if (a.head === undefined || b.head === undefined) {
        return Number(a.head === undefined) - Number(b.head === undefined);
      }
      return compareServices(a.head, b.head);
    })
    .map((entry) => entry.group);
}

/**
 * ch バッジの色。mirakc はブランドカラーを持たないため、networkId /
 * serviceId から安定した色相を導出する (oklch、白文字が乗る明度)。
 */
export function serviceColor(service: Service): string {
  const seed = (service.networkId * 37 + service.serviceId * 13) % 360;
  return `oklch(0.56 0.13 ${seed})`;
}

/** ロゴ画像 URL (hasLogoData のときのみ)。 */
export function serviceLogoUrl(service: Service): string | undefined {
  return service.hasLogoData ? `/api/mirakc/services/${service.id}/logo` : undefined;
}
