import type { components } from "./api/schema.d.ts";
import { programProgress } from "./datetime.ts";
import { type ChannelType, sortServices } from "./service.ts";

type Service = components["schemas"]["MirakurunService"];
type Program = components["schemas"]["MirakurunProgram"];

/**
 * 指定サービスで現在オンエア中の番組を引く。番組名が無い (= 番組情報を
 * 取得できていない) ものは「番組なし」として扱い undefined を返す。EPG の
 * Table が `!program.name` を落とすのと同じ基準。
 */
export function findAiring(
  programs: Program[],
  service: Service,
  now: number,
): Program | undefined {
  return programs.find(
    (program) =>
      !!program.name &&
      program.networkId === service.networkId &&
      program.serviceId === service.serviceId &&
      program.startAt <= now &&
      now < program.startAt + program.duration,
  );
}

/**
 * 視聴画面の局の一覧。放送波で絞り、番組が届いている場合は放送中の番組が無い
 * 局 (サブチャンネル等) を外す。番組がまだ無い (programs が undefined。取得中・
 * 失敗) 間は絞り込まず、その放送波の全部の局を番組なしで返す。
 */
export function airingChannels(
  services: Service[],
  programs: Program[] | undefined,
  channelType: ChannelType,
  now: number,
): { service: Service; program?: Program; progress: number }[] {
  const channels = sortServices(services).filter((service) => service.channel.type === channelType);
  if (programs === undefined) {
    return channels.map((service) => ({ service, progress: 0 }));
  }
  return channels.flatMap((service) => {
    const program = findAiring(programs, service, now);
    return program ? [{ service, program, progress: programProgress(program, now) }] : [];
  });
}
