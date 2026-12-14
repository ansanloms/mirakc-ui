import { type ReactNode, useState } from "react";
import type { LiveCommentMapping } from "../../lib/api/live-comment-settings.ts";
import { type ChannelGroup, sortChannelGroups } from "../../lib/service.ts";
import Button from "../atoms/Button.tsx";
import PageHeader from "../organisms/PageHeader.tsx";
import MappingCard from "../organisms/LiveComment/MappingCard.tsx";
import DefaultsButton, {
  type DefaultRegionOption,
} from "../organisms/LiveComment/DefaultsButton.tsx";
import ColorSchemeToggle from "../../islands/ColorSchemeToggle.tsx";
import { t } from "../../locales/i18n.ts";
import ConfirmDialog from "../molecules/ConfirmDialog.tsx";
import List from "../molecules/List.tsx";
import ListSkeleton from "../molecules/ListSkeleton.tsx";
import State from "../molecules/State.tsx";
import Toast from "../molecules/Toast.tsx";
import { useToast } from "../../hooks/use-toast.ts";
import styles from "./LiveCommentSettings.module.css";

const NO_MAPPINGS: LiveCommentMapping[] = [];
const NO_CHANNELS: ChannelGroup[] = [];

type Props = {
  /** 一覧の状態。loading は一覧の位置を骨組みに、error は取得失敗の表示にする。 */
  status: "loading" | "error" | "ready";

  /** error の「再試行」。 */
  onRetry: () => void;

  /** 登録済みの割り当て一覧。ready のときに渡す。 */
  mappings?: LiveCommentMapping[];

  /** チャンネルのバッジ・名前の表示に使うチャンネル一覧。ready のときに渡す。 */
  channels?: ChannelGroup[];

  /** トグル・削除の処理中。操作を無効にする。 */
  busy?: boolean;

  /** デフォルト一括登録の地域選択肢。空ならボタンを出さない。 */
  regions: DefaultRegionOption[];

  /** デフォルト一括登録の処理中。 */
  applyingDefaults?: boolean;

  /** 選択地域のデフォルトを一括登録する (既存は上書き)。 */
  onApplyDefaults: (regionId: string) => void;

  /** 新規登録モーダル (/settings/live-comments/new) へ遷移する。 */
  onAdd: () => void;

  /** 編集モーダル (/settings/live-comments/$id) へ遷移する。 */
  onEdit: (mapping: LiveCommentMapping) => void;

  /** 有効/停止を切り替える。失敗は reject。結果は template がトーストで出す。 */
  onToggle: (mapping: LiveCommentMapping) => Promise<void>;

  /** 割り当てを削除する。失敗は reject。結果は template がトーストで出す。 */
  onRemove: (mapping: LiveCommentMapping) => Promise<void>;

  /** 設定ポータル (/settings) へ戻る。 */
  onBackToSettings: () => void;

  /** 番組表へ戻る。 */
  onBack: () => void;

  /** 視聴画面 (/watch) へ遷移する。 */
  onOpenWatch: () => void;

  /** モーダル用のスロット (子ルートの Outlet を流し込む)。 */
  children?: ReactNode;
};

/**
 * 実況連携の管理ページ。ツールバー + 集計付きヘッダ + 割り当てカード一覧。
 * 読み込み中は見出しだけ出して一覧を骨組みにし、取得に失敗したら「再試行」
 * 付きのエラーを出す。登録/編集モーダルは子ルートが描画し、`children`
 * (Outlet) としてこの上に重なる (KeywordRules テンプレと同じ構成)。切り替え・
 * 削除の結果はトーストで出す。
 */
export default function LiveCommentSettings(props: Props) {
  const { toast, show } = useToast();
  const ready = props.status === "ready";
  const mappings = props.mappings ?? NO_MAPPINGS;
  const channels = props.channels ?? NO_CHANNELS;

  const channelOf = (mapping: LiveCommentMapping): ChannelGroup | undefined =>
    channels.find((channel) => channel.id === mapping.channel);

  const enabledCount = mappings.filter((m) => m.enabled).length;

  const toggle = (mapping: LiveCommentMapping) => {
    props
      .onToggle(mapping)
      .then(() =>
        show(t(mapping.enabled ? "common.toast.disabled" : "common.toast.enabled"), "success"),
      )
      .catch(() => show(t("common.toast.toggleFailed"), "error"));
  };

  // 削除の確認。閉じる動き中も題を出せるよう、対象は閉じても残す。
  const [removing, setRemoving] = useState<LiveCommentMapping | null>(null);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removePending, setRemovePending] = useState(false);

  const askRemove = (mapping: LiveCommentMapping) => {
    setRemoving(mapping);
    setRemoveOpen(true);
  };

  // 結果はトーストで伝わるので、成功でも失敗でも確認は閉じる。
  const remove = (mapping: LiveCommentMapping) => {
    setRemovePending(true);
    props
      .onRemove(mapping)
      .then(() => show(t("common.toast.removed"), "success"))
      .catch(() => show(t("common.toast.removeFailed"), "error"))
      .finally(() => {
        setRemovePending(false);
        setRemoveOpen(false);
      });
  };

  // 表示は選局番号順。サービスが引けない行は末尾に置き、channel の昇順で並べる。
  // 数値混じり ("9" < "16") と BS ("BS15_0") を素直に並べるため numeric 比較を使う。
  const rankOf = new Map(
    sortChannelGroups(channels.filter((channel) => channel.services.length > 0)).map(
      (channel, index) => [channel.id, index] as const,
    ),
  );
  const sorted = [...mappings].sort((a, b) => {
    const rankA = rankOf.get(a.channel) ?? Number.POSITIVE_INFINITY;
    const rankB = rankOf.get(b.channel) ?? Number.POSITIVE_INFINITY;
    if (rankA !== rankB) {
      return rankA < rankB ? -1 : 1;
    }
    return a.channel.localeCompare(b.channel, undefined, { numeric: true });
  });

  return (
    <div className="app-root">
      <PageHeader
        icon="message-square"
        title={t("liveComment.title")}
        subtitle={t("liveComment.subtitle")}
        links={[
          {
            icon: "table-2",
            label: t("liveComment.toolbar.epg"),
            onClick: props.onBack,
          },
          {
            icon: "tv",
            label: t("watch.open"),
            onClick: props.onOpenWatch,
          },
          {
            icon: "settings",
            label: t("liveComment.toolbar.settings"),
            onClick: props.onBackToSettings,
          },
        ]}
      >
        <ColorSchemeToggle />
      </PageHeader>

      <main className={styles.page}>
        <div className={styles.pageInner}>
          <div className={styles.pageHead}>
            <div className={styles.pageHeadText}>
              <h2 className={styles.pageTitle}>{t("liveComment.head.title")}</h2>
              {ready && (
                <p className={styles.pageSummary}>
                  {t("liveComment.head.summary", {
                    total: mappings.length,
                    enabled: enabledCount,
                  })}
                </p>
              )}
            </div>
            {ready && (
              <Button
                variant="primary"
                icon="plus"
                className={styles.addButton}
                onClick={props.onAdd}
              >
                {t("liveComment.add")}
              </Button>
            )}
          </div>
          {ready && props.regions.length > 0 && (
            <div className={styles.defaultsRow}>
              <DefaultsButton
                regions={props.regions}
                busy={props.applyingDefaults}
                onApply={props.onApplyDefaults}
              />
            </div>
          )}
          {props.status === "loading" && <ListSkeleton rows={3} label={t("common.loading")} />}
          {props.status === "error" && (
            <State
              variant="error"
              title={t("liveComment.loadFailed")}
              description={t("common.loadFailedDescription")}
              action={
                <Button icon="refresh-cw" onClick={props.onRetry}>
                  {t("common.retry")}
                </Button>
              }
            />
          )}
          {ready && mappings.length === 0 && (
            <State
              title={t("liveComment.empty.title")}
              description={t("liveComment.empty.description")}
            />
          )}
          {ready && mappings.length > 0 && (
            <List>
              {sorted.map((mapping) => (
                <MappingCard
                  key={mapping.id}
                  mapping={mapping}
                  channel={channelOf(mapping)}
                  disabled={props.busy}
                  onToggle={() => toggle(mapping)}
                  onEdit={() => props.onEdit(mapping)}
                  onRemove={() => askRemove(mapping)}
                />
              ))}
            </List>
          )}
        </div>
      </main>

      <ConfirmDialog
        open={removeOpen}
        danger
        pending={removePending}
        title={t("liveComment.removeDialog.title", {
          channel: removing ? (channelOf(removing)?.name ?? removing.channel) : "",
        })}
        confirmLabel={t("liveComment.card.remove")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => removing && remove(removing)}
        onCancel={() => setRemoveOpen(false)}
      />

      {props.children}

      {toast !== null && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          leaving={toast.leaving}
          action={toast.action}
        />
      )}
    </div>
  );
}
