import { createFileRoute, redirect } from "@tanstack/react-router";
import { parseSearchFilter, parseSearchText } from "../../../lib/program-search.ts";

// 検索はページ (/search) へ移った。古い URL (/program/<channelType>/search) は検索語 (?q=) と
// 切り替え (?filter=reserved) を引き継いで寄せる。?d=・?program= は引き継がない。
export const Route = createFileRoute("/program/$channelType/search")({
  validateSearch: (search: Record<string, unknown>): { q?: string; filter?: "reserved" } => ({
    q: parseSearchText(search.q),
    filter: parseSearchFilter(search.filter),
  }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/search", search: { q: search.q, filter: search.filter } });
  },
});
