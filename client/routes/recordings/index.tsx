import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { $api } from "../../lib/api/client.ts";
import { fetchRecordingHistory } from "../../lib/api/recording-history.ts";
import { DEFAULT_CHANNEL_TYPE, parseProgramId } from "../../lib/service.ts";
import { resolvePageStatus } from "../../lib/query-status.ts";
import { useNow } from "../../hooks/use-now.ts";
import { t } from "../../locales/i18n.ts";
import ProgramDetail from "../../islands/ProgramDetail.tsx";
import RecordingsTemplate from "../../components/templates/Recordings.tsx";

/** ?program=<番組の id> 番組詳細を開く。 */
type RecordingsSearch = { program?: number };

export const Route = createFileRoute("/recordings/")({
  validateSearch: (search: Record<string, unknown>): RecordingsSearch => ({
    program: parseProgramId(search.program),
  }),
  component: RecordingsPage,
});

/**
 * 録画の画面の「予約」タブ。予約の取得・取り消しを行い、表示は templates/Recordings に委ねる。
 * 番組詳細は ?program= で開き、予約の行を選ぶと search に載せる。
 */
function RecordingsPage() {
  const { program } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = t("recordings.title");
  }, []);

  const currentEpochMs = useNow(60_000);

  const schedules = $api.useQuery("get", "/recording/schedules");
  const services = $api.useQuery("get", "/services");
  // mirakc の録画の履歴。失敗・取得中は履歴なしで出し、画面の状態には入れない。
  const history = useQuery({
    queryKey: ["get", "/recording/history"],
    queryFn: () => fetchRecordingHistory(),
  });
  const removeSchedule = $api.useMutation("delete", "/recording/schedules/{program_id}");

  // error にするのは予約の取得の失敗だけ。局の一覧が失敗したときは、局名なしで一覧を出す。
  const status = resolvePageStatus([schedules], [services]);

  return (
    <RecordingsTemplate
      status={status}
      onRetry={() => {
        void schedules.refetch();
      }}
      schedules={status === "ready" ? schedules.data : undefined}
      history={status === "ready" ? history.data : undefined}
      services={status === "ready" ? services.data : undefined}
      currentEpochMs={currentEpochMs}
      onSelect={(schedule) =>
        navigate({ search: (prev) => ({ ...prev, program: schedule.program.id }) })
      }
      onCancel={async (schedule) => {
        await removeSchedule.mutateAsync({
          params: { path: { program_id: schedule.program.id } },
        });
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["get", "/recording/schedules"] }),
          queryClient.invalidateQueries({ queryKey: ["get", "/recording/history"] }),
        ]);
      }}
      onOpenProgramGuide={() =>
        navigate({
          to: "/program/$channelType",
          params: { channelType: DEFAULT_CHANNEL_TYPE },
        })
      }
    >
      {program !== undefined && (
        <ProgramDetail
          programId={program}
          fallbackPrograms={history.data?.map((s) => s.program)}
          onClose={() => navigate({ search: (prev) => ({ ...prev, program: undefined }) })}
        />
      )}
    </RecordingsTemplate>
  );
}
