import type { ReactNode } from "react";
import type { LiveCommentMapping } from "../../lib/api/live-comment-settings.ts";
import { type ChannelGroup, sortChannelGroups } from "../../lib/service.ts";
import Button from "../atoms/Button.tsx";
import Icon from "../atoms/Icon.tsx";
import PageHeader from "../organisms/PageHeader.tsx";
import MappingCard from "../organisms/LiveComment/MappingCard.tsx";
import DefaultsButton, {
  type DefaultRegionOption,
} from "../organisms/LiveComment/DefaultsButton.tsx";
import ColorSchemeToggle from "../../islands/ColorSchemeToggle.tsx";
import { t } from "../../locales/i18n.ts";
import styles from "./LiveCommentSettings.module.css";

type Props = {
  /** 登録済みの割り当て一覧。 */
  mappings: LiveCommentMapping[];

  /** チャンネルのバッジ・名前の表示に使うチャンネル一覧。 */
  channels: ChannelGroup[];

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

  /** 有効/停止を切り替える。 */
  onToggle: (mapping: LiveCommentMapping) => void;

  /** 割り当てを削除する。 */
  onRemove: (mapping: LiveCommentMapping) => void;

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
 * 空状態は登録ボタン付きの案内を出す。登録/編集モーダルは子ルートが描画し、
 * `children` (Outlet) としてこの上に重なる (KeywordRules テンプレと同じ構成)。
 */
export default function LiveCommentSettings(props: Props) {
  const channelOf = (mapping: LiveCommentMapping): ChannelGroup | undefined =>
    props.channels.find((channel) => channel.id === mapping.channel);

  const enabledCount = props.mappings.filter((m) => m.enabled).length;

  // 表示は選局番号順。サービスが引けない行は末尾に置き、channel の昇順で並べる。
  // 数値混じり ("9" < "16") と BS ("BS15_0") を素直に並べるため numeric 比較を使う。
  const rankOf = new Map(
    sortChannelGroups(props.channels.filter((channel) => channel.services.length > 0)).map(
      (channel, index) => [channel.id, index] as const,
    ),
  );
  const sorted = [...props.mappings].sort((a, b) => {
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
          {props.mappings.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon}>
                <Icon name="message-square" size={44} />
              </span>
              <h2 className={styles.emptyTitle}>{t("liveComment.empty.title")}</h2>
              <p className={styles.emptyText}>{t("liveComment.empty.description")}</p>
              <div className={styles.emptyActions}>
                <Button
                  variant="primary"
                  icon="plus"
                  className={styles.addButton}
                  onClick={props.onAdd}
                >
                  {t("liveComment.add")}
                </Button>
                <DefaultsButton
                  regions={props.regions}
                  busy={props.applyingDefaults}
                  onApply={props.onApplyDefaults}
                />
              </div>
            </div>
          ) : (
            <>
              <div className={styles.pageHead}>
                <div className={styles.pageHeadText}>
                  <h2 className={styles.pageTitle}>{t("liveComment.head.title")}</h2>
                  <p className={styles.pageSummary}>
                    {t("liveComment.head.summary", {
                      total: props.mappings.length,
                      enabled: enabledCount,
                    })}
                  </p>
                </div>
                <Button
                  variant="primary"
                  icon="plus"
                  className={styles.addButton}
                  onClick={props.onAdd}
                >
                  {t("liveComment.add")}
                </Button>
              </div>
              {props.regions.length > 0 && (
                <div className={styles.defaultsRow}>
                  <DefaultsButton
                    regions={props.regions}
                    busy={props.applyingDefaults}
                    onApply={props.onApplyDefaults}
                  />
                </div>
              )}
              <ul className={styles.list}>
                {sorted.map((mapping) => (
                  <li key={mapping.id}>
                    <MappingCard
                      mapping={mapping}
                      channel={channelOf(mapping)}
                      disabled={props.busy}
                      onToggle={() => props.onToggle(mapping)}
                      onEdit={() => props.onEdit(mapping)}
                      onRemove={() => props.onRemove(mapping)}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </main>

      {props.children}
    </div>
  );
}
