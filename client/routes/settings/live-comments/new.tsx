import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useShowToast } from "../../../hooks/use-toast.ts";
import { t } from "../../../locales/i18n.ts";
import { $api } from "../../../lib/api/client.ts";
import {
  addLiveCommentMapping,
  type LiveCommentMappingInput,
} from "../../../lib/api/live-comment-settings.ts";
import { buildChannelGroups } from "../../../lib/service.ts";
import MappingFormModal from "../../../components/organisms/LiveComment/MappingFormModal.tsx";

export const Route = createFileRoute("/settings/live-comments/new")({
  component: NewLiveCommentMappingModal,
});

/** 実況コメント割り当ての新規登録モーダル。閉じる = 設定のページへ戻る。 */
function NewLiveCommentMappingModal() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const show = useShowToast();

  const services = $api.useQuery("get", "/services");
  const channels = $api.useQuery("get", "/channels");

  const channelGroups = useMemo(
    () => buildChannelGroups(channels.data ?? [], services.data ?? []),
    [channels.data, services.data],
  );

  // 閉じる = open を false にして fade させ、終わってから設定のページへ戻る。
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);

  const add = useMutation({
    mutationFn: (input: LiveCommentMappingInput) => addLiveCommentMapping(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["live-comment-settings"] });
      show(t("common.toast.added"), "success");
      close();
    },
    // 失敗では閉じず、入力を残す。文言はダイアログの中に出す (isError から決める)。
  });

  return (
    <MappingFormModal
      open={open}
      channels={channelGroups}
      busy={add.isPending}
      error={add.isError ? t("common.toast.addFailed") : undefined}
      onSave={(input) => add.mutate(input)}
      onClose={close}
      onClosed={() => navigate({ to: "/settings" })}
    />
  );
}
