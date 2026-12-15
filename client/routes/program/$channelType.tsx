import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import type { components } from "../../lib/api/schema.d.ts";
import { fetchRecordingHistory } from "../../lib/api/recording-history.ts";
import { mergeForProgramTable } from "../../lib/recording-schedules.ts";
import {
  CHANNEL_TYPES,
  type ChannelType,
  DEFAULT_CHANNEL_TYPE,
  parseProgramId,
  serviceOfProgram,
} from "../../lib/service.ts";
import { useProgramQueries } from "../../hooks/use-program-queries.ts";
import { useNow } from "../../hooks/use-now.ts";
import { nowEpochMs, startOfHourEpochMs, zonedFromEpochMs } from "../../lib/datetime.ts";
import { resolvePageStatus } from "../../lib/query-status.ts";
import { t } from "../../locales/i18n.ts";
import ProgramDetail from "../../islands/ProgramDetail.tsx";
import ProgramTemplate from "../../components/templates/Program.tsx";

type Program = components["schemas"]["MirakurunProgram"];

/**
 * ?d=<epoch ms> 日付、?program=<番組の id> 番組詳細。
 */
type ProgramSearch = { d?: number; program?: number };

/** 既定の表示基準 (本日の現在時。分秒は切り捨て) の epoch ms。 */
function defaultTargetMs(): number {
  return startOfHourEpochMs(nowEpochMs());
}

function isChannelType(value: string): value is ChannelType {
  return (CHANNEL_TYPES as readonly string[]).includes(value);
}

export const Route = createFileRoute("/program/$channelType")({
  // 不正な channel type は既定へ寄せる。
  beforeLoad: ({ params }) => {
    if (!isChannelType(params.channelType)) {
      throw redirect({
        to: "/program/$channelType",
        params: { channelType: DEFAULT_CHANNEL_TYPE },
      });
    }
  },
  validateSearch: (search: Record<string, unknown>): ProgramSearch => ({
    d: search.d !== undefined && Number.isInteger(Number(search.d)) ? Number(search.d) : undefined,
    program: parseProgramId(search.program),
  }),
  component: ProgramLayout,
});

/**
 * 番組表レイアウト。ツールバー + グリッド (番組表) を描画し、番組詳細は ?program= を受けた
 * `ProgramDetail` として、表の右端に重なる。
 */
function ProgramLayout() {
  const { channelType: rawChannelType } = Route.useParams();
  const { d, program } = Route.useSearch();
  const navigate = Route.useNavigate();

  // beforeLoad で検証済みのため channel type として確定できる。
  const channelType = rawChannelType as ChannelType;

  useEffect(() => {
    document.title = t("program.title");
  }, []);

  const targetMs = d ?? defaultTargetMs();

  // 現在時刻ラインを分単位で追従させるため 1 分ごとに進める。
  const currentDate = zonedFromEpochMs(useNow(60_000));

  const { services, programs, recordingSchedules } = useProgramQueries();

  // mirakc の録画の履歴。finished・failed は予約の一覧でなく履歴にある版がある。失敗・取得中は履歴なし。
  const history = useQuery({
    queryKey: ["get", "/recording/history"],
    queryFn: () => fetchRecordingHistory(),
  });
  const schedulesWithHistory = mergeForProgramTable(recordingSchedules.data ?? [], history.data);

  // 日付変更は ?d= を更新する。レイアウトのパスへ戻す (詳細は閉じる)。
  const handleSetTargetDate = (date: Temporal.ZonedDateTime) => {
    navigate({
      to: "/program/$channelType",
      params: { channelType },
      search: { d: date.epochMilliseconds },
    });
  };

  // channel type 切替はパスを変える (詳細は閉じる)。
  const handleChangeChannelType = (next: ChannelType) => {
    navigate({
      to: "/program/$channelType",
      params: { channelType: next },
      search: (prev) => ({ ...prev, program: undefined }),
    });
  };

  // 番組セルのクリック = 詳細のパネルを開く (?program=)。番組の属する channel type に
  // 合わせて遷移する。
  const handleSelectProgram = (program: Program) => {
    const service = serviceOfProgram(services.data ?? [], program);
    const nextChannelType = service?.channel.type ?? channelType;
    navigate({
      to: "/program/$channelType",
      params: { channelType: nextChannelType },
      search: (prev) => ({ ...prev, program: program.id }),
    });
  };

  // 詳細を閉じる = ?program= を落とす。?d= は保つ。
  const handleCloseDetail = () => {
    navigate({
      to: "/program/$channelType",
      params: { channelType },
      search: (prev) => ({ ...prev, program: undefined }),
    });
  };

  // 録画予約の取得の失敗はページをエラーにしない (予約の印が出ないだけ)。
  const status = resolvePageStatus([services, programs]);
  const handleRetry = () => {
    for (const query of [services, programs]) {
      if (query.isError) {
        void query.refetch();
      }
    }
  };

  // 「現在」= ?d= を落とし、既定 (今の時の頭から 24 時間) へ戻す。?program= は保つ。
  const handleNow = () => {
    navigate({ search: (prev) => ({ ...prev, d: undefined }) });
  };

  return (
    <ProgramTemplate
      status={status}
      onRetry={handleRetry}
      onNow={handleNow}
      services={services.data ?? []}
      programs={programs.data ?? []}
      recordingSchedules={schedulesWithHistory}
      targetDate={zonedFromEpochMs(targetMs)}
      setTargetDate={handleSetTargetDate}
      currentDate={currentDate}
      channelType={channelType}
      onChangeChannelType={handleChangeChannelType}
      onSelectProgram={handleSelectProgram}
      selectedProgramId={program}
    >
      <Outlet />
      <ProgramDetail programId={program} onClose={handleCloseDetail} />
    </ProgramTemplate>
  );
}
