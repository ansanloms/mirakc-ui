import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  fetchNotificationSettings,
  type NotificationSettings,
  saveNotificationSettings,
  sendTestDiscord,
} from "../../lib/api/notification-settings.ts";
import { resolvePageStatus } from "../../lib/query-status.ts";
import { t } from "../../locales/i18n.ts";
import NotificationTemplate from "../../components/templates/Notification.tsx";

export const Route = createFileRoute("/settings/notification")({
  component: NotificationSettingsPage,
});

/**
 * 通知設定ページ (Discord)。設定の取得・保存・テスト送信を行い、表示は
 * templates/Notification に委ねる。/api/notification-settings は
 * mirakc-ui 自身の API のため $api ではなく素の TanStack Query を使う。
 */
function NotificationSettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = t("notification.title");
  }, []);

  const settings = useQuery({
    queryKey: ["notification-settings"],
    queryFn: () => fetchNotificationSettings(),
  });

  const save = useMutation({
    mutationFn: (input: NotificationSettings) => saveNotificationSettings(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notification-settings"] }),
  });
  const testDiscord = useMutation({
    mutationFn: (target: { webhookUrl: string }) => sendTestDiscord(target),
  });

  // データが無いまま失敗している間は、既定値で上書きしないよう入力欄を出さない。
  // 取得済みなら、再取得が失敗しても入力欄を残す。
  const status = resolvePageStatus([settings]);

  return (
    <NotificationTemplate
      status={status}
      onRetry={() => void settings.refetch()}
      settings={status === "ready" ? settings.data : undefined}
      saving={save.isPending}
      testing={testDiscord.isPending}
      onSave={async (input) => {
        await save.mutateAsync(input);
      }}
      onTestDiscord={async (target) => {
        await testDiscord.mutateAsync(target);
      }}
      onBackToSettings={() => navigate({ to: "/settings" })}
      onOpenWatch={() => navigate({ to: "/watch" })}
      onBack={() => navigate({ to: "/" })}
    />
  );
}
