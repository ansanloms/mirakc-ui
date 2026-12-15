import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { t } from "../../../locales/i18n.ts";
import { $api } from "../../../lib/api/client.ts";
import {
  type LiveCommentMappingInput,
  updateLiveCommentMapping,
} from "../../../lib/api/live-comment-settings.ts";
import { liveCommentMappingsQuery } from "../../../lib/api/queries.ts";
import { useChannelGroups } from "../../../hooks/use-channel-groups.ts";
import { useSaveAndClose } from "../../../hooks/use-save-and-close.ts";
import MappingFormModal from "../../../components/organisms/LiveComment/MappingFormModal.tsx";

export const Route = createFileRoute("/settings/live-comments/$id")({
  component: EditLiveCommentMappingModal,
});

/** 実況コメント割り当ての編集モーダル。URL の id から対象を引いて表示する。 */
function EditLiveCommentMappingModal() {
  const { id } = Route.useParams();
  const navigate = useNavigate();

  const mappings = useQuery(liveCommentMappingsQuery);
  const services = $api.useQuery("get", "/services");
  const channels = $api.useQuery("get", "/channels");

  const channelGroups = useChannelGroups(channels.data, services.data);

  const mapping = (mappings.data ?? []).find((m) => m.id === id);

  const close = () => navigate({ to: "/settings" });

  // 読み込み完了後も対象が無い (削除済み等) なら設定のページへ戻す。
  useEffect(() => {
    if (!mappings.isPending && mapping === undefined) {
      close();
    }
  }, [mappings.isPending, mapping]);

  // 失敗では閉じず、入力を残す。文言はダイアログの中に出す (isError から決める)。
  const update = useSaveAndClose({
    mutationFn: (input: LiveCommentMappingInput) => updateLiveCommentMapping(id, input),
    invalidateKey: liveCommentMappingsQuery.queryKey,
    successMessage: t("common.toast.saved"),
    close,
  });

  if (mapping === undefined) {
    return null;
  }

  return (
    <MappingFormModal
      open
      initial={mapping}
      channels={channelGroups}
      busy={update.isPending}
      error={update.isError ? t("common.toast.saveFailed") : undefined}
      onSave={(input) => update.mutate(input)}
      onClose={close}
    />
  );
}
