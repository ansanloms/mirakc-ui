import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { buildUpcoming } from "../lib/keyword-preview.ts";
import { groupByDay, parseSearchText, searchPrograms } from "../lib/program-search.ts";
import { resolvePageStatus } from "../lib/query-status.ts";
import { parseProgramId } from "../lib/service.ts";
import { useNow } from "../hooks/use-now.ts";
import { useProgramQueries } from "../hooks/use-program-queries.ts";
import { t } from "../locales/i18n.ts";
import ProgramDetail from "../islands/ProgramDetail.tsx";
import SearchTemplate from "../components/templates/Search.tsx";

/** ?q=<検索語> 検索語、?program=<番組の id> 番組詳細。 */
type SearchSearch = { q?: string; program?: number };

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): SearchSearch => ({
    q: parseSearchText(search.q),
    program: parseProgramId(search.program),
  }),
  component: SearchPage,
});

/**
 * 検索のページ。今後 7 日の番組から、番組名に検索語を含むものを日ごとに並べる。検索欄はヘッダにあり
 * (`__root.tsx`)、ここは ?q= を読むだけ。番組詳細は ?program= で、検索のページの上に開く。
 */
function SearchPage() {
  const { q, program } = Route.useSearch();
  const navigate = Route.useNavigate();

  useEffect(() => {
    document.title = t("search.title");
  }, []);

  const currentEpochMs = useNow(60_000);
  const { services, programs, recordingSchedules } = useProgramQueries();

  // error にするのは番組の取得の失敗だけ。局と予約の一覧が失敗したときは、局名と予約なしで出す。
  const status = resolvePageStatus([programs], [services, recordingSchedules]);

  const upcoming = useMemo(
    () => buildUpcoming(programs.data ?? [], services.data ?? [], currentEpochMs),
    [programs.data, services.data, currentEpochMs],
  );
  const groups = useMemo(
    () => groupByDay(searchPrograms(upcoming, q ?? ""), currentEpochMs),
    [upcoming, q, currentEpochMs],
  );

  return (
    <SearchTemplate
      status={status}
      onRetry={() => {
        void programs.refetch();
      }}
      query={q ?? ""}
      groups={groups}
      services={services.data ?? []}
      schedules={recordingSchedules.data ?? []}
      currentEpochMs={currentEpochMs}
      onSelect={(selected) => navigate({ search: (prev) => ({ ...prev, program: selected.id }) })}
      keywordLinkProps={{
        to: "/recordings/keywords/new",
        search: { keyword: (q ?? "").trim() },
      }}
    >
      {program !== undefined && (
        <ProgramDetail
          programId={program}
          onClose={() => navigate({ search: (prev) => ({ ...prev, program: undefined }) })}
        />
      )}
    </SearchTemplate>
  );
}
