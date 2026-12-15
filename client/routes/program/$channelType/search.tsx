import { createFileRoute, redirect } from "@tanstack/react-router";
import { parseSearchText } from "../../../lib/program-search.ts";

// 検索はページ (/search) へ移った。古い URL (/program/<channelType>/search) は検索語 (?q=) だけを
// 引き継いで寄せる。?filter=・?d=・?program= は引き継がない。
export const Route = createFileRoute("/program/$channelType/search")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({
    q: parseSearchText(search.q),
  }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/search", search: { q: search.q } });
  },
});
