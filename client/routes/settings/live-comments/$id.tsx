import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useShowToast } from "../../../hooks/use-toast.ts";
import { t } from "../../../locales/i18n.ts";
import { $api } from "../../../lib/api/client.ts";
import {
  fetchLiveCommentMappings,
  type LiveCommentMappingInput,
  updateLiveCommentMapping,
} from "../../../lib/api/live-comment-settings.ts";
import { buildChannelGroups } from "../../../lib/service.ts";
import MappingFormModal from "../../../components/organisms/LiveComment/MappingFormModal.tsx";

export const Route = createFileRoute("/settings/live-comments/$id")({
  component: EditLiveCommentMappingModal,
});

/** 実況コメント割り当ての編集モーダル。URL の id から対象を引いて表示する。 */
function EditLiveCommentMappingModal() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const show = useShowToast();

  const mappings = useQuery({
    queryKey: ["live-comment-settings"],
    queryFn: () => fetchLiveCommentMappings(),
  });
  const services = $api.useQuery("get", "/services");
  const channels = $api.useQuery("get", "/channels");

  const channelGroups = useMemo(
    () => buildChannelGroups(channels.data ?? [], services.data ?? []),
    [channels.data, services.data],
  );

  const mapping = (mappings.data ?? []).find((m) => m.id === id);

  const leave = () => navigate({ to: "/settings" });

  // 閉じる = open を false にして fade させ、終わってから設定のページへ戻る。
  // 同じ route のまま別の id へ移ったときは、開き直す。
  const [open, setOpen] = useState(true);
  const [prevId, setPrevId] = useState(id);
  if (id !== prevId) {
    setPrevId(id);
    setOpen(true);
  }
  const close = () => setOpen(false);

  // 読み込み完了後も対象が無い (削除済み等) なら、動かさず設定のページへ戻す。
  useEffect(() => {
    if (!mappings.isPending && mapping === undefined) {
      leave();
    }
  }, [mappings.isPending, mapping]);

  const update = useMutation({
    mutationFn: (input: LiveCommentMappingInput) => updateLiveCommentMapping(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["live-comment-settings"] });
      show(t("common.toast.saved"), "success");
      close();
    },
    // 失敗では閉じず、入力を残す。文言はダイアログの中に出す (isError から決める)。
  });

  if (mapping === undefined) {
    return null;
  }

  return (
    <MappingFormModal
      open={open}
      initial={mapping}
      channels={channelGroups}
      busy={update.isPending}
      error={update.isError ? t("common.toast.saveFailed") : undefined}
      onSave={(input) => update.mutate(input)}
      onClose={close}
      onClosed={leave}
    />
  );
}
