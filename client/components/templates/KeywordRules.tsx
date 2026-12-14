import { type ReactNode, useMemo } from "react";
import type { components } from "../../lib/api/schema.d.ts";
import { matchesKeywordRule } from "../../../server/lib/keyword-rules.ts";
import type { KeywordRule } from "../../lib/api/keyword-rules.ts";
import type { ChannelGroup } from "../../lib/service.ts";
import { buildUpcoming } from "../../lib/keyword-preview.ts";
import Button from "../atoms/Button.tsx";
import PageHeader from "../organisms/PageHeader.tsx";
import RuleCard from "../organisms/KeywordRules/RuleCard.tsx";
import ColorSchemeToggle from "../../islands/ColorSchemeToggle.tsx";
import { t } from "../../locales/i18n.ts";
import List from "../molecules/List.tsx";
import ListSkeleton from "../molecules/ListSkeleton.tsx";
import State from "../molecules/State.tsx";
import Toast from "../molecules/Toast.tsx";
import { useToast } from "../../hooks/use-toast.ts";
import styles from "./KeywordRules.module.css";

type Service = components["schemas"]["MirakurunService"];
type Program = components["schemas"]["MirakurunProgram"];

const NO_RULES: KeywordRule[] = [];
const NO_SERVICES: Service[] = [];
const NO_CHANNELS: ChannelGroup[] = [];
const NO_PROGRAMS: Program[] = [];

type Props = {
  /** 一覧の状態。loading は一覧の位置を骨組みに、error は取得失敗の表示にする。 */
  status: "loading" | "error" | "ready";

  /** error の「再試行」。 */
  onRetry: () => void;

  /** 登録済みルール一覧。ready のときに渡す。 */
  rules?: KeywordRule[];

  /** 一致プレビュー (今後 7 日間) の組み立てに使うサービス一覧。ready のときに渡す。 */
  services?: Service[];

  /** チャンネル条件チップの表示に使うチャンネル一覧。ready のときに渡す。 */
  channels?: ChannelGroup[];

  /** 一致件数の対象にする番組一覧。ready のときに渡す。 */
  programs?: Program[];

  /** 現在時刻 (epoch ms)。「今後 7 日間」の起点。データ源 (route) が注入する。 */
  currentEpochMs: number;

  /** トグル・削除の処理中。操作を無効にする。 */
  busy?: boolean;

  /** 新規登録モーダル (/settings/keywords/new) へ遷移する。 */
  onAdd: () => void;

  /** 編集モーダル (/settings/keywords/$ruleId) へ遷移する。 */
  onEdit: (rule: KeywordRule) => void;

  /** 有効/停止を切り替える。失敗は reject。結果は template がトーストで出す。 */
  onToggle: (rule: KeywordRule) => Promise<void>;

  /** ルールを削除する。失敗は reject。結果は template がトーストで出す。 */
  onRemove: (rule: KeywordRule) => Promise<void>;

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
 * キーワード自動録画の管理ページ。ツールバー + 集計付きヘッダ + ルールカード
 * 一覧。読み込み中は見出しだけ出して一覧を骨組みにし、取得に失敗したら
 * 「再試行」付きのエラーを出す。登録/編集モーダルは子ルートが描画し、
 * `children` (Outlet) としてこの上に重なる。切り替え・削除の結果はトースト
 * で出す。
 */
export default function KeywordRules(props: Props) {
  const { toast, show } = useToast();
  const ready = props.status === "ready";
  const rules = props.rules ?? NO_RULES;

  const upcoming = useMemo(
    () =>
      buildUpcoming(
        props.programs ?? NO_PROGRAMS,
        props.services ?? NO_SERVICES,
        props.currentEpochMs,
      ),
    [props.programs, props.services, props.currentEpochMs],
  );

  const matchCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const rule of rules) {
      counts.set(
        rule.id,
        upcoming.filter((entry) => matchesKeywordRule(rule, entry.target)).length,
      );
    }
    return counts;
  }, [rules, upcoming]);

  // 有効ルールのいずれかに一致する番組数 (重複は 1 番組と数える)。
  const totalUpcoming = useMemo(() => {
    const ids = new Set<number>();
    for (const rule of rules) {
      if (!rule.enabled) {
        continue;
      }
      for (const entry of upcoming) {
        if (matchesKeywordRule(rule, entry.target)) {
          ids.add(entry.program.id);
        }
      }
    }
    return ids.size;
  }, [rules, upcoming]);

  const enabledCount = rules.filter((rule) => rule.enabled).length;

  const toggle = (rule: KeywordRule) => {
    props
      .onToggle(rule)
      .then(() =>
        show(t(rule.enabled ? "common.toast.disabled" : "common.toast.enabled"), "success"),
      )
      .catch(() => show(t("common.toast.toggleFailed"), "error"));
  };

  const remove = (rule: KeywordRule) => {
    props
      .onRemove(rule)
      .then(() => show(t("common.toast.removed"), "success"))
      .catch(() => show(t("common.toast.removeFailed"), "error"));
  };

  return (
    <div className="app-root">
      <PageHeader
        icon="tag"
        title={t("keyword.title")}
        subtitle={t("keyword.subtitle")}
        links={[
          {
            icon: "table-2",
            label: t("keyword.toolbar.epg"),
            onClick: props.onBack,
          },
          {
            icon: "tv",
            label: t("watch.open"),
            onClick: props.onOpenWatch,
          },
          {
            icon: "settings",
            label: t("keyword.toolbar.settings"),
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
              <h2 className={styles.pageTitle}>{t("keyword.head.title")}</h2>
              {ready && (
                <p className={styles.pageSummary}>
                  {t("keyword.head.summary", {
                    total: rules.length,
                    enabled: enabledCount,
                    matches: totalUpcoming,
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
                {t("keyword.add")}
              </Button>
            )}
          </div>
          {props.status === "loading" && <ListSkeleton rows={3} label={t("common.loading")} />}
          {props.status === "error" && (
            <State
              variant="error"
              title={t("keyword.loadFailed")}
              description={t("common.loadFailedDescription")}
              action={
                <Button icon="refresh-cw" onClick={props.onRetry}>
                  {t("common.retry")}
                </Button>
              }
            />
          )}
          {ready && rules.length === 0 && (
            <State title={t("keyword.empty.title")} description={t("keyword.empty.description")} />
          )}
          {ready && rules.length > 0 && (
            <List>
              {rules.map((rule) => (
                <RuleCard
                  key={rule.id}
                  rule={rule}
                  channels={props.channels ?? NO_CHANNELS}
                  matchCount={matchCounts.get(rule.id) ?? 0}
                  disabled={props.busy}
                  onToggle={() => toggle(rule)}
                  onEdit={() => props.onEdit(rule)}
                  onRemove={() => remove(rule)}
                />
              ))}
            </List>
          )}
        </div>
      </main>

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
