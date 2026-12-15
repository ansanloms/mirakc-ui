import { useMemo } from "react";
import type { components } from "../lib/api/schema.d.ts";
import { buildChannelGroups } from "../lib/service.ts";

type Service = components["schemas"]["MirakurunService"];
type Channel = components["schemas"]["MirakurunChannel"];

/** チャンネルとサービスから、条件チップ等に使う channel 単位の一覧を組む。 */
export function useChannelGroups(channels: Channel[] | undefined, services: Service[] | undefined) {
  return useMemo(() => buildChannelGroups(channels ?? [], services ?? []), [channels, services]);
}
