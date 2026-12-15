import { useQueryClient } from "@tanstack/react-query";
import { $api } from "../lib/api/client.ts";
import type { components } from "../lib/api/schema.d.ts";
import { serviceOfProgram } from "../lib/service.ts";
import { useProgramQueries } from "../hooks/use-program-queries.ts";
import { useToastView } from "../hooks/use-toast-view.tsx";
import { useNow } from "../hooks/use-now.ts";
import { useMediaQuery } from "../hooks/use-media-query.ts";
import { formatYmdHms } from "../lib/datetime.ts";
import { PC_MEDIA_QUERY } from "../lib/media-query.ts";
import { t } from "../locales/i18n.ts";
import ProgramDetailPanel from "../components/organisms/Program/DetailPanel.tsx";

type Program = components["schemas"]["MirakurunProgram"];

type Props = {
  /** 開く番組の id (URL の ?program=)。無ければ閉じる。 */
  programId: number | undefined;

  /** 閉じる。 */
  onClose: () => void;

  /** 番組表にも予約にも無いときに最後に引く番組の一覧 (録画の履歴の番組等)。 */
  fallbackPrograms?: Program[];
};

/**
 * 番組詳細。番組表・検索・録画の一覧が、本体と同じ枠の中に重ねて置く。programId から番組を引き、
 * 録画予約の追加と取り消しを行う。番組表に無い番組 (放送が終わった等) は、予約が持つ番組、次に fallbackPrograms で出す。
 */
export default function ProgramDetail({ programId, onClose, fallbackPrograms }: Props) {
  const queryClient = useQueryClient();

  // 結果のトースト。template のトーストとは別に、この島が自分で描く。
  const { toast, show } = useToastView();

  // 960px より大きい (media.css の --pc と同じ境界) は背後を操作できるパネル、以下は幕つきのシート。
  const wide = useMediaQuery(PC_MEDIA_QUERY);

  // 放送状態 (未開始/放送中/終了) を分単位で追従させる。
  const currentEpochMs = useNow(60_000);

  // 開いていない間は取得しない (録画の画面は、番組表の取得を持たない)。
  const { services, programs, recordingSchedules } = useProgramQueries({
    enabled: programId !== undefined,
  });
  const addRecordingSchedule = $api.useMutation("post", "/recording/schedules");
  const removeRecordingSchedule = $api.useMutation("delete", "/recording/schedules/{program_id}");

  const invalidateSchedules = () =>
    queryClient.invalidateQueries({
      queryKey: ["get", "/recording/schedules"],
    });

  const program =
    programId === undefined
      ? undefined
      : ((programs.data ?? []).find((p) => p.id === programId) ??
        (recordingSchedules.data ?? []).find((s) => s.program.id === programId)?.program ??
        (fallbackPrograms ?? []).find((p) => p.id === programId));
  const service = program ? serviceOfProgram(services.data ?? [], program) : undefined;
  const schedule = program
    ? (recordingSchedules.data ?? []).find((s) => s.program.id === program.id)
    : undefined;

  const handleAddRecordingSchedule = async (target: Program) => {
    try {
      await addRecordingSchedule.mutateAsync({
        body: {
          options: {
            contentPath: `${formatYmdHms(target.startAt)}_${target.id}_${target.name}.m2ts`,
          },
          programId: target.id,
        },
      });
    } catch (error) {
      console.error("failed to add recording schedule:", error);
      show(t("program.detail.toast.reserveFailed"), "error");
      return;
    }
    show(t("program.detail.toast.reserved"), "success");
    await invalidateSchedules();
  };

  const handleRemoveRecordingSchedule = async (target: Program) => {
    try {
      await removeRecordingSchedule.mutateAsync({
        params: { path: { program_id: target.id } },
      });
    } catch (error) {
      console.error("failed to remove recording schedule:", error);
      show(t("program.detail.toast.cancelFailed"), "error");
      return;
    }
    show(t("program.detail.toast.cancelled"), "success");
    await invalidateSchedules();
  };

  // 開いている間は幕の上に出すためパネルの中、閉じた後も見せるため閉じている間は外に描く (同時には 1 か所)。
  const open = program !== undefined;

  return (
    <>
      <ProgramDetailPanel
        program={program}
        service={service}
        recordingSchedule={schedule}
        addRecordingSchedule={handleAddRecordingSchedule}
        removeRecordingSchedule={handleRemoveRecordingSchedule}
        loading={
          recordingSchedules.isPending ||
          addRecordingSchedule.isPending ||
          removeRecordingSchedule.isPending
        }
        currentEpochMs={currentEpochMs}
        open={open}
        onClose={onClose}
        modal={!wide}
        overlay={open ? toast : undefined}
      />
      {!open && toast}
    </>
  );
}
