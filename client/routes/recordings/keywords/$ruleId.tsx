import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useShowToast } from "../../../hooks/use-toast.ts";
import { t } from "../../../locales/i18n.ts";
import { $api } from "../../../lib/api/client.ts";
import {
  fetchKeywordRules,
  type KeywordRuleInput,
  updateKeywordRule,
} from "../../../lib/api/keyword-rules.ts";
import { buildUpcoming } from "../../../lib/keyword-preview.ts";
import { buildChannelGroups } from "../../../lib/service.ts";
import { useNow } from "../../../hooks/use-now.ts";
import RuleFormModal from "../../../components/organisms/KeywordRules/RuleFormModal.tsx";

export const Route = createFileRoute("/recordings/keywords/$ruleId")({
  component: EditKeywordRuleModal,
});

/** キーワードルールの編集モーダル。URL の ruleId から対象を引いて表示する。 */
function EditKeywordRuleModal() {
  const { ruleId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const show = useShowToast();

  const currentEpochMs = useNow(60_000);
  const rules = useQuery({
    queryKey: ["keyword-rules"],
    queryFn: () => fetchKeywordRules(),
  });
  const services = $api.useQuery("get", "/services");
  const channels = $api.useQuery("get", "/channels");
  const programs = $api.useQuery("get", "/programs");

  const channelGroups = useMemo(
    () => buildChannelGroups(channels.data ?? [], services.data ?? []),
    [channels.data, services.data],
  );

  const rule = (rules.data ?? []).find((r) => r.id === ruleId);

  const leave = () => navigate({ to: "/recordings/keywords" });

  // 閉じる = open を false にして fade させ、終わってから一覧へ戻る。
  // 同じ route のまま別の ruleId へ移ったときは、開き直す。
  const [open, setOpen] = useState(true);
  const [prevRuleId, setPrevRuleId] = useState(ruleId);
  if (ruleId !== prevRuleId) {
    setPrevRuleId(ruleId);
    setOpen(true);
  }
  const close = () => setOpen(false);

  // 読み込み完了後も対象が無い (削除済み等) なら、動かさず一覧へ戻す。
  useEffect(() => {
    if (!rules.isPending && rule === undefined) {
      leave();
    }
  }, [rules.isPending, rule]);

  const update = useMutation({
    mutationFn: (input: KeywordRuleInput) => updateKeywordRule(ruleId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["keyword-rules"] });
      show(t("common.toast.saved"), "success");
      close();
    },
    // 失敗では閉じず、入力を残す。文言はダイアログの中に出す (isError から決める)。
  });

  const upcoming = useMemo(
    () => buildUpcoming(programs.data ?? [], services.data ?? [], currentEpochMs),
    [programs.data, services.data, currentEpochMs],
  );

  if (rule === undefined) {
    return null;
  }

  return (
    <RuleFormModal
      open={open}
      initial={rule}
      channels={channelGroups}
      upcoming={upcoming}
      busy={update.isPending}
      error={update.isError ? t("common.toast.saveFailed") : undefined}
      onSave={(input) => update.mutate(input)}
      onClose={close}
      onClosed={leave}
    />
  );
}
