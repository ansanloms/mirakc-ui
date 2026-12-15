import { useNavigate } from "@tanstack/react-router";
import type { components } from "../lib/api/schema.d.ts";
import { defaultWatchSearch } from "../lib/watch-search.ts";

type Service = components["schemas"]["MirakurunService"];

/**
 * 局を選んで /watch/$serviceId へ遷移する関数を返す。
 * search は既定値に戻し、history state の selected:true で「リスト操作由来」を伝える。
 */
export function useSelectWatchService(): (service: Service) => void {
  const navigate = useNavigate();
  return (service) => {
    void navigate({
      to: "/watch/$serviceId",
      params: { serviceId: String(service.id) },
      search: defaultWatchSearch,
      state: { selected: true },
    });
  };
}
