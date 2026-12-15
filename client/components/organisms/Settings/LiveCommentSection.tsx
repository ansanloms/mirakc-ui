import { useState } from "react";
import type { LiveCommentMapping } from "../../../lib/api/live-comment-settings.ts";
import { type ChannelGroup, sortChannelGroups } from "../../../lib/service.ts";
import Button from "../../atoms/Button.tsx";
import SectionTitle from "../../atoms/SectionTitle.tsx";
import ConfirmDialog from "../../molecules/ConfirmDialog.tsx";
import List from "../../molecules/List.tsx";
import State from "../../molecules/State.tsx";
import MappingCard from "../LiveComment/MappingCard.tsx";
import DefaultsButton, { type DefaultRegionOption } from "../LiveComment/DefaultsButton.tsx";
import type { ShowToast } from "../../../hooks/use-toast.ts";
import { t } from "../../../locales/i18n.ts";
import styles from "./LiveCommentSection.module.css";

const NO_MAPPINGS: LiveCommentMapping[] = [];
const NO_CHANNELS: ChannelGroup[] = [];

export type LiveCommentSectionProps = {
  /** 登録済みの割り当て一覧。 */
  mappings?: LiveCommentMapping[];

  /** チャンネルのバッジ・名前の表示に使うチャンネル一覧。 */
  channels?: ChannelGroup[];

  /** トグル・削除の処理中。操作を無効にする。 */
  busy?: boolean;

  /** デフォルト一括登録の地域選択肢。空ならボタンを出さない。 */
  regions: DefaultRegionOption[];

  /** デフォルト一括登録の処理中。 */
  applyingDefaults?: boolean;

  /** mirakc のチャンネルの一覧が取れていない。true の間は既定値を追加せず、その旨をトーストで出す。 */
  defaultsUnavailable?: boolean;

  /**
   * 選択地域の既定値を一括登録し、追加できた件数を返す (既存の設定はそのままにして、追加で登録する)。
   * 途中で追加に失敗したら、そこで止めて failed: true で返す。結果は節がトーストで出す。
   * 想定外の例外は reject で届く。そのときも失敗のトーストを出す。
   */
  onApplyDefaults: (regionId: string) => Promise<{ added: number; failed: boolean }>;

  /** 新規登録モーダル (/settings/live-comments/new) へ遷移する。 */
  onAdd: () => void;

  /** 編集モーダル (/settings/live-comments/$id) へ遷移する。 */
  onEdit: (mapping: LiveCommentMapping) => void;

  /** 有効/停止を切り替える。失敗は reject。結果は節がトーストで出す。 */
  onToggle: (mapping: LiveCommentMapping) => Promise<void>;

  /** 割り当てを削除する。失敗は reject。結果は節がトーストで出す。 */
  onRemove: (mapping: LiveCommentMapping) => Promise<void>;

  /** 切り替え・削除の結果をトーストで出す。 */
  onToast: ShowToast;
};

/**
 * 設定の「実況コメント」の節。割り当ての一覧 + 追加と地域の既定値の登録。切り替え・
 * 削除の結果はトーストで出す。登録/編集モーダルは子ルートが描画する。
 */
export default function LiveCommentSection(props: LiveCommentSectionProps) {
  const show = props.onToast;
  const mappings = props.mappings ?? NO_MAPPINGS;
  const channels = props.channels ?? NO_CHANNELS;

  const channelOf = (mapping: LiveCommentMapping): ChannelGroup | undefined =>
    channels.find((channel) => channel.id === mapping.channel);

  const toggle = (mapping: LiveCommentMapping) => {
    props
      .onToggle(mapping)
      .then(() =>
        show(t(mapping.enabled ? "common.toast.disabled" : "common.toast.enabled"), "success"),
      )
      .catch(() => show(t("common.toast.toggleFailed"), "error"));
  };

  // 取得できないなら、既定値の枠を開く前に知らせる。true なら開いてよい。
  const checkDefaultsAvailable = () => {
    if (props.defaultsUnavailable) {
      show(t("liveComment.defaults.toast.unavailable"), "error");
      return false;
    }
    return true;
  };

  const applyDefaults = (regionId: string) => {
    if (!checkDefaultsAvailable()) {
      return;
    }
    props
      .onApplyDefaults(regionId)
      .then(({ added, failed }) => {
        if (failed) {
          show(
            added > 0
              ? t("liveComment.defaults.toast.partial", { count: added })
              : t("liveComment.defaults.toast.failed"),
            "error",
          );
          return;
        }
        show(
          added > 0
            ? t("liveComment.defaults.toast.added", { count: added })
            : t("liveComment.defaults.toast.none"),
          "success",
        );
      })
      .catch(() => show(t("liveComment.defaults.toast.failed"), "error"));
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
    <section className={styles.section}>
      <SectionTitle>{t("liveComment.title")}</SectionTitle>
      {mappings.length === 0 ? (
        <State
          title={t("liveComment.empty.title")}
          description={t("liveComment.empty.description")}
        />
      ) : (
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
      <div className={styles.actions}>
        <Button icon="plus" onClick={props.onAdd}>
          {t("liveComment.add")}
        </Button>
        {props.regions.length > 0 && (
          <DefaultsButton
            regions={props.regions}
            busy={props.applyingDefaults}
            onBeforeOpen={checkDefaultsAvailable}
            onApply={applyDefaults}
          />
        )}
      </div>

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
    </section>
  );
}
