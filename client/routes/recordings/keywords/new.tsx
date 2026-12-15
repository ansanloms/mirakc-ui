import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useShowToast } from "../../../hooks/use-toast.ts";
import { t } from "../../../locales/i18n.ts";
import { $api } from "../../../lib/api/client.ts";
import { addKeywordRule, type KeywordRuleInput } from "../../../lib/api/keyword-rules.ts";
import { buildUpcoming } from "../../../lib/keyword-preview.ts";
import { parseSearchText } from "../../../lib/program-search.ts";
import { buildChannelGroups } from "../../../lib/service.ts";
import { useNow } from "../../../hooks/use-now.ts";
import RuleFormModal from "../../../components/organisms/KeywordRules/RuleFormModal.tsx";

/** ?keyword=<キーワード> キーワードの欄の初期値。検索のページから開くときに渡す。 */
type NewKeywordSearch = { keyword?: string };

export const Route = createFileRoute("/recordings/keywords/new")({
  validateSearch: (search: Record<string, unknown>): NewKeywordSearch => ({
    keyword: parseSearchText(search.keyword),
  }),
  component: NewKeywordRuleModal,
});

/** キーワードルールの新規登録モーダル。閉じる = 一覧へ戻る (開いた元には戻らない)。 */
function NewKeywordRuleModal() {
  const { keyword } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const show = useShowToast();

  const currentEpochMs = useNow(60_000);
  const services = $api.useQuery("get", "/services");
  const channels = $api.useQuery("get", "/channels");
  const programs = $api.useQuery("get", "/programs");

  const channelGroups = useMemo(
    () => buildChannelGroups(channels.data ?? [], services.data ?? []),
    [channels.data, services.data],
  );

  // 閉じる = open を false にして fade させ、終わってから一覧へ戻る。
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);

  const add = useMutation({
    mutationFn: (input: KeywordRuleInput) => addKeywordRule(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["keyword-rules"] });
      show(t("common.toast.added"), "success");
      close();
    },
    // 失敗では閉じず、入力を残す。文言はダイアログの中に出す (isError から決める)。
  });

  const upcoming = useMemo(
    () => buildUpcoming(programs.data ?? [], services.data ?? [], currentEpochMs),
    [programs.data, services.data, currentEpochMs],
  );

  return (
    <RuleFormModal
      open={open}
      defaultKeyword={keyword}
      channels={channelGroups}
      upcoming={upcoming}
      busy={add.isPending}
      error={add.isError ? t("common.toast.addFailed") : undefined}
      onSave={(input) => add.mutate(input)}
      onClose={close}
      onClosed={() => navigate({ to: "/recordings/keywords" })}
    />
  );
}
