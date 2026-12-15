import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { $api } from "../lib/api/client.ts";
import {
  addLiveCommentMapping,
  fetchLiveCommentMappings,
  type LiveCommentMapping,
  removeLiveCommentMapping,
  updateLiveCommentMapping,
} from "../lib/api/live-comment-settings.ts";
import {
  fetchNotificationSettings,
  type NotificationSettings,
  saveNotificationSettings,
  sendTestDiscord,
} from "../lib/api/notification-settings.ts";
import { buildChannelGroups } from "../lib/service.ts";
import { resolvePageStatus } from "../lib/query-status.ts";
import { planDefaultApply } from "../lib/live-comment-defaults.ts";
import { LIVE_COMMENT_DEFAULT_REGIONS } from "../assets/datas/live-comment-defaults.ts";
import { useColorScheme } from "../hooks/use-color-scheme.ts";
import { t } from "../locales/i18n.ts";
import SettingsTemplate from "../components/templates/Settings.tsx";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});

/**
 * 設定ページ (レイアウト)。通知設定と実況コメントの割り当ての取得・保存・切り替え・削除を行い、
 * 表示は templates/Settings に委ねる。実況コメントの登録/編集モーダルは子ルート
 * (/settings/live-comments/new, /settings/live-comments/$id) が描画し、`<Outlet/>`
 * としてこの上に重なる。/api/notification-settings と /api/live-comment-settings は
 * mirakc-ui 自身の API のため $api ではなく素の TanStack Query を使う (チャンネル選択肢の
 * サービス一覧は mirakc の OpenAPI 由来なので $api)。
 */
function SettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [colorScheme, setColorScheme] = useColorScheme();

  useEffect(() => {
    document.title = t("settings.title");
  }, []);

  const notification = useQuery({
    queryKey: ["notification-settings"],
    queryFn: () => fetchNotificationSettings(),
  });
  const mappings = useQuery({
    queryKey: ["live-comment-settings"],
    queryFn: () => fetchLiveCommentMappings(),
  });
  const services = $api.useQuery("get", "/services");
  const channels = $api.useQuery("get", "/channels");

  // カードのバッジ・名前は channel 単位で表示する。配下サービスをフル解決する。
  const channelGroups = useMemo(
    () => buildChannelGroups(channels.data ?? [], services.data ?? []),
    [channels.data, services.data],
  );

  const save = useMutation({
    mutationFn: (input: NotificationSettings) => saveNotificationSettings(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notification-settings"] }),
  });
  const testDiscord = useMutation({
    mutationFn: (target: { webhookUrl: string }) => sendTestDiscord(target),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["live-comment-settings"] });

  // 有効/停止トグル (全項目上書きの PUT)。
  const toggle = useMutation({
    mutationFn: (mapping: LiveCommentMapping) => {
      const { id: _id, createdAt: _createdAt, ...input } = mapping;
      return updateLiveCommentMapping(mapping.id, {
        ...input,
        enabled: !mapping.enabled,
      });
    },
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (mapping: LiveCommentMapping) => removeLiveCommentMapping(mapping.id),
    onSuccess: invalidate,
  });

  // デフォルトの一括登録。mirakc に存在する channel のうち、登録済みと同じ対応を除いて
  // 新規追加する (上書きしない)。登録済みは、画面の状態ではなく取り直した最新を使う。
  // 取り直しに失敗したら何も追加しない。
  // 追加できた件数と、途中で失敗したかを返す (失敗したらそこで止める)。追加できた分を
  // 一覧に出すため onSettled で取得し直す。
  const applyDefaults = useMutation({
    mutationFn: async (regionId: string) => {
      const region = LIVE_COMMENT_DEFAULT_REGIONS.find((r) => r.id === regionId);
      if (region === undefined) {
        return { added: 0, failed: false };
      }
      const existing = new Set(channelGroups.map((c) => c.id));
      let registered: LiveCommentMapping[];
      try {
        registered = await fetchLiveCommentMappings();
      } catch {
        return { added: 0, failed: true };
      }
      const plan = planDefaultApply(region.mappings, existing, registered);
      let added = 0;
      for (const input of plan.adds) {
        try {
          await addLiveCommentMapping(input);
        } catch {
          return { added, failed: true };
        }
        added += 1;
      }
      return { added, failed: false };
    },
    onSettled: invalidate,
  });

  // error にするのは mirakc-ui 自身の取得 (通知設定・対応) の失敗だけ。mirakc 由来の取得が
  // 失敗したときは、空の一覧で ready として続ける。データが無いまま失敗している間は、
  // 既定値で上書きしないよう入力欄を出さない。取得済みなら、再取得が失敗しても残す
  // (通知の節は ready から外れると unmount され、未保存の下書きが消えるため、この性質を保つ)。
  // 状態と再試行は節ごとに持ち、片方の取得の遅れ・失敗でもう片方を止めない。
  const notificationStatus = resolvePageStatus([notification]);
  const liveCommentStatus = resolvePageStatus([mappings], [services, channels]);
  const retry = (queries: { isError: boolean; refetch: () => unknown }[]) => () => {
    for (const query of queries) {
      if (query.isError) {
        void query.refetch();
      }
    }
  };

  return (
    <SettingsTemplate
      display={{ colorScheme, onColorSchemeChange: setColorScheme }}
      notification={
        notificationStatus === "ready" && notification.data !== undefined
          ? {
              status: "ready",
              onRetry: retry([notification]),
              settings: notification.data,
              saving: save.isPending,
              testing: testDiscord.isPending,
              onSave: async (input) => {
                await save.mutateAsync(input);
              },
              onTestDiscord: async (target) => {
                await testDiscord.mutateAsync(target);
              },
            }
          : {
              status: notificationStatus === "ready" ? "loading" : notificationStatus,
              onRetry: retry([notification]),
            }
      }
      liveComment={
        liveCommentStatus === "ready"
          ? {
              status: "ready",
              onRetry: retry([mappings, services, channels]),
              mappings: mappings.data,
              channels: channelGroups,
              busy: toggle.isPending || remove.isPending,
              regions: LIVE_COMMENT_DEFAULT_REGIONS.map(({ id, label }) => ({
                id,
                label,
              })),
              applyingDefaults: applyDefaults.isPending,
              defaultsUnavailable: services.data === undefined || channels.data === undefined,
              onApplyDefaults: (regionId) => applyDefaults.mutateAsync(regionId),
              onAdd: () => navigate({ to: "/settings/live-comments/new" }),
              onEdit: (mapping) =>
                navigate({
                  to: "/settings/live-comments/$id",
                  params: { id: mapping.id },
                }),
              onToggle: async (mapping) => {
                await toggle.mutateAsync(mapping);
              },
              onRemove: async (mapping) => {
                await remove.mutateAsync(mapping);
              },
            }
          : {
              status: liveCommentStatus,
              onRetry: retry([mappings, services, channels]),
            }
      }
    >
      <Outlet />
    </SettingsTemplate>
  );
}
