import { defaultQuality, normalizeQuality, type Quality } from "../../server/lib/quality.ts";

export type WatchSearch = { audioTrack: number; quality: Quality; caption: boolean };

/**
 * /watch/$serviceId へ遷移する際の search param の既定値。
 * 番組表・番組詳細・サービス選択など、視聴開始リンクはすべてこれを使う。
 */
export const defaultWatchSearch: WatchSearch = {
  audioTrack: 0,
  quality: defaultQuality,
  caption: true,
};

/** 番組表・番組詳細から視聴ページ (/watch/$serviceId) へ張る Link の props。 */
export function watchLinkProps(serviceId: number) {
  return {
    to: "/watch/$serviceId",
    params: { serviceId: String(serviceId) },
    search: defaultWatchSearch,
    state: { selected: true },
  } as const;
}

/** URL の search を audioTrack / quality / caption に検証する。不正な値は既定値に倒す。 */
export function parseWatchSearch(search: Record<string, unknown>): WatchSearch {
  return {
    audioTrack: Number.isInteger(Number(search.audioTrack))
      ? Math.max(0, Number(search.audioTrack))
      : 0,
    quality: normalizeQuality(search.quality),
    caption: search.caption !== false && search.caption !== "false",
  };
}
