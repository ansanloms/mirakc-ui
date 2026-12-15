import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { t } from "../../../locales/i18n.ts";
import { $api } from "../../../lib/api/client.ts";
import { addKeywordRule, type KeywordRuleInput } from "../../../lib/api/keyword-rules.ts";
import { parseSearchText } from "../../../lib/program-search.ts";
import { keywordRulesQuery } from "../../../lib/api/queries.ts";
import { useChannelGroups } from "../../../hooks/use-channel-groups.ts";
import { useSaveAndClose } from "../../../hooks/use-save-and-close.ts";
import { useUpcoming } from "../../../hooks/use-upcoming.ts";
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

  const currentEpochMs = useNow(60_000);
  const services = $api.useQuery("get", "/services");
  const channels = $api.useQuery("get", "/channels");
  const programs = $api.useQuery("get", "/programs");

  const channelGroups = useChannelGroups(channels.data, services.data);

  const close = () => navigate({ to: "/recordings/keywords" });

  // 失敗では閉じず、入力を残す。文言はダイアログの中に出す (isError から決める)。
  const add = useSaveAndClose({
    mutationFn: (input: KeywordRuleInput) => addKeywordRule(input),
    invalidateKey: keywordRulesQuery.queryKey,
    successMessage: t("common.toast.added"),
    close,
  });

  const upcoming = useUpcoming(programs.data, services.data, currentEpochMs);

  return (
    <RuleFormModal
      open
      defaultKeyword={keyword}
      channels={channelGroups}
      upcoming={upcoming}
      busy={add.isPending}
      error={add.isError ? t("common.toast.addFailed") : undefined}
      onSave={(input) => add.mutate(input)}
      onClose={close}
    />
  );
}
