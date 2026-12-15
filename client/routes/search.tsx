import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { fetchRecordingHistory } from "../lib/api/recording-history.ts";
import { buildUpcoming } from "../lib/keyword-preview.ts";
import {
  groupByDay,
  groupSchedulesByDay,
  parseSearchFilter,
  parseSearchText,
  searchPrograms,
  searchReserved,
} from "../lib/program-search.ts";
import { resolvePageStatus } from "../lib/query-status.ts";
import { parseProgramId } from "../lib/service.ts";
import { useNow } from "../hooks/use-now.ts";
import { useProgramQueries } from "../hooks/use-program-queries.ts";
import { t } from "../locales/i18n.ts";
import ProgramDetail from "../islands/ProgramDetail.tsx";
import SearchTemplate from "../components/templates/Search.tsx";

/** ?q=<検索語> 検索語、?filter=reserved 「録画予約」(無ければ「すべて」)、?program=<番組の id> 番組詳細。 */
type SearchSearch = { q?: string; filter?: "reserved"; program?: number };

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): SearchSearch => ({
    q: parseSearchText(search.q),
    filter: parseSearchFilter(search.filter),
    program: parseProgramId(search.program),
  }),
  component: SearchPage,
});

/**
 * 検索のページ。「すべて」は今後 7 日の番組から、番組名に検索語を含むものを日ごとに並べる。
 * 「録画予約」は全部の状態の予約 (履歴を含む) を、開始の新しい順に並べ、検索語があれば番組名で絞る。
 * 検索欄はヘッダにあり (`__root.tsx`)、ここは ?q=・?filter= を読む。番組詳細は ?program= で、
 * 検索のページの上に開く。
 */
function SearchPage() {
  const { q, filter, program } = Route.useSearch();
  const navigate = Route.useNavigate();

  useEffect(() => {
    document.title = t("search.title");
  }, []);

  const currentEpochMs = useNow(60_000);
  const { services, programs, recordingSchedules } = useProgramQueries();

  // mirakc の録画の履歴。失敗・取得中は履歴なしで出し、画面の状態には入れない。
  const history = useQuery({
    queryKey: ["get", "/recording/history"],
    queryFn: () => fetchRecordingHistory(),
  });

  const reserved = filter === "reserved";
  // error にするのは、いま見ている一覧の取得の失敗だけ。「すべて」は番組、「録画予約」は予約。
  // 局の一覧が失敗したときは局名なしで、「すべて」で予約の一覧が失敗したときは予約なしで出す。
  const status = reserved
    ? resolvePageStatus([recordingSchedules], [services])
    : resolvePageStatus([programs], [services, recordingSchedules]);

  const upcoming = useMemo(
    () => buildUpcoming(programs.data ?? [], services.data ?? [], currentEpochMs),
    [programs.data, services.data, currentEpochMs],
  );
  const groups = useMemo(
    () => groupByDay(searchPrograms(upcoming, q ?? ""), currentEpochMs),
    [upcoming, q, currentEpochMs],
  );
  const reservedGroups = useMemo(
    () => groupSchedulesByDay(searchReserved(recordingSchedules.data ?? [], history.data, q ?? "")),
    [recordingSchedules.data, history.data, q],
  );

  // 件数は、取得できている側だけ出す。「すべて」は検索語が空だと結果を出さないので、出さない。
  const allCount =
    programs.data === undefined || (q ?? "").trim() === ""
      ? undefined
      : groups.reduce((sum, group) => sum + group.programs.length, 0);
  const reservedCount =
    recordingSchedules.data === undefined
      ? undefined
      : reservedGroups.reduce((sum, group) => sum + group.schedules.length, 0);

  return (
    <SearchTemplate
      status={status}
      onRetry={() => {
        void (reserved ? recordingSchedules : programs).refetch();
      }}
      query={q ?? ""}
      filter={reserved ? "reserved" : "all"}
      onFilterChange={(next) =>
        navigate({
          search: (prev) => ({ ...prev, filter: next === "reserved" ? "reserved" : undefined }),
        })
      }
      allCount={allCount}
      reservedCount={reservedCount}
      groups={groups}
      reservedGroups={reservedGroups}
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
          fallbackPrograms={history.data?.map((s) => s.program)}
          onClose={() => navigate({ search: (prev) => ({ ...prev, program: undefined }) })}
        />
      )}
    </SearchTemplate>
  );
}
