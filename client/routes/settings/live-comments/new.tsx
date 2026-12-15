import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { t } from "../../../locales/i18n.ts";
import { $api } from "../../../lib/api/client.ts";
import {
  addLiveCommentMapping,
  type LiveCommentMappingInput,
} from "../../../lib/api/live-comment-settings.ts";
import { liveCommentMappingsQuery } from "../../../lib/api/queries.ts";
import { useChannelGroups } from "../../../hooks/use-channel-groups.ts";
import { useSaveAndClose } from "../../../hooks/use-save-and-close.ts";
import MappingFormModal from "../../../components/organisms/LiveComment/MappingFormModal.tsx";

export const Route = createFileRoute("/settings/live-comments/new")({
  component: NewLiveCommentMappingModal,
});

/** 実況コメント割り当ての新規登録モーダル。閉じる = 設定のページへ戻る。 */
function NewLiveCommentMappingModal() {
  const navigate = useNavigate();

  const services = $api.useQuery("get", "/services");
  const channels = $api.useQuery("get", "/channels");

  const channelGroups = useChannelGroups(channels.data, services.data);

  const close = () => navigate({ to: "/settings" });

  // 失敗では閉じず、入力を残す。文言はダイアログの中に出す (isError から決める)。
  const add = useSaveAndClose({
    mutationFn: (input: LiveCommentMappingInput) => addLiveCommentMapping(input),
    invalidateKey: liveCommentMappingsQuery.queryKey,
    successMessage: t("common.toast.added"),
    close,
  });

  return (
    <MappingFormModal
      open
      channels={channelGroups}
      busy={add.isPending}
      error={add.isError ? t("common.toast.addFailed") : undefined}
      onSave={(input) => add.mutate(input)}
      onClose={close}
    />
  );
}
