import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { t } from "../../../locales/i18n.ts";
import { $api } from "../../../lib/api/client.ts";
import { type KeywordRuleInput, updateKeywordRule } from "../../../lib/api/keyword-rules.ts";
import { keywordRulesQuery } from "../../../lib/api/queries.ts";
import { useChannelGroups } from "../../../hooks/use-channel-groups.ts";
import { useSaveAndClose } from "../../../hooks/use-save-and-close.ts";
import { useUpcoming } from "../../../hooks/use-upcoming.ts";
import { useNow } from "../../../hooks/use-now.ts";
import RuleFormModal from "../../../components/organisms/KeywordRules/RuleFormModal.tsx";

export const Route = createFileRoute("/recordings/keywords/$ruleId")({
  component: EditKeywordRuleModal,
});

/** キーワードルールの編集モーダル。URL の ruleId から対象を引いて表示する。 */
function EditKeywordRuleModal() {
  const { ruleId } = Route.useParams();
  const navigate = useNavigate();

  const currentEpochMs = useNow(60_000);
  const rules = useQuery(keywordRulesQuery);
  const services = $api.useQuery("get", "/services");
  const channels = $api.useQuery("get", "/channels");
  const programs = $api.useQuery("get", "/programs");

  const channelGroups = useChannelGroups(channels.data, services.data);

  const rule = (rules.data ?? []).find((r) => r.id === ruleId);

  const close = () => navigate({ to: "/recordings/keywords" });

  // 読み込み完了後も対象が無い (削除済み等) なら一覧へ戻す。
  useEffect(() => {
    if (!rules.isPending && rule === undefined) {
      close();
    }
  }, [rules.isPending, rule]);

  // 失敗では閉じず、入力を残す。文言はダイアログの中に出す (isError から決める)。
  const update = useSaveAndClose({
    mutationFn: (input: KeywordRuleInput) => updateKeywordRule(ruleId, input),
    invalidateKey: keywordRulesQuery.queryKey,
    successMessage: t("common.toast.saved"),
    close,
  });

  const upcoming = useUpcoming(programs.data, services.data, currentEpochMs);

  if (rule === undefined) {
    return null;
  }

  return (
    <RuleFormModal
      open
      initial={rule}
      channels={channelGroups}
      upcoming={upcoming}
      busy={update.isPending}
      error={update.isError ? t("common.toast.saveFailed") : undefined}
      onSave={(input) => update.mutate(input)}
      onClose={close}
    />
  );
}
