import { useState } from "react";
import type { LiveCommentMapping } from "../../../lib/api/live-comment-settings.ts";
import type { ChannelGroup } from "../../../lib/service.ts";
import { COMMENT_SOURCE_ORDER, commentSourceLabel } from "../../../lib/comment-source.ts";
import Button from "../../atoms/Button.tsx";
import IconButton from "../../atoms/IconButton.tsx";
import ToggleSwitch from "../../atoms/ToggleSwitch.tsx";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import ListRow from "../../molecules/ListRow.tsx";
import { t } from "../../../locales/i18n.ts";
import styles from "./MappingCard.module.css";

type Props = {
  /** 表示する割り当て。 */
  mapping: LiveCommentMapping;

  /** mapping.channel に対応するチャンネル (バッジ・チャンネル名の表示に使う)。 */
  channel?: ChannelGroup;

  /** 有効/停止を切り替える。 */
  onToggle: () => void;

  /** 編集モーダルを開く。 */
  onEdit: () => void;

  /** 割り当てを削除する (インライン確認の「削除」確定時)。 */
  onRemove: () => void;

  /** 更新処理中などで操作を受け付けない状態。 */
  disabled?: boolean;
};

/**
 * 一覧の補足の文。「<取得元> <ID>」を「・」(common.separator.caption) でつなぎ、割り当てが無ければ案内、
 * 停止なら「停止中」を後ろに付ける。
 */
function mappingCaption(mapping: LiveCommentMapping): string {
  // 取得元の表示順に並べる (保存順に依存しない安定表示)。
  const assignments = [...mapping.assignments].sort(
    (a, b) => COMMENT_SOURCE_ORDER.indexOf(a.source) - COMMENT_SOURCE_ORDER.indexOf(b.source),
  );
  const parts =
    assignments.length === 0
      ? [t("liveComment.card.noAssignments")]
      : assignments.map((assignment) =>
          t("liveComment.card.assignment", {
            source: commentSourceLabel(assignment.source),
            id: assignment.channelId,
          }),
        );
  if (!mapping.enabled) {
    parts.push(t("liveComment.card.off"));
  }
  return parts.join(t("common.separator.caption"));
}

/**
 * 実況コメント割り当ての行。有効/停止スイッチ・チャンネル (バッジ + 名前)・
 * 取得元ごとの実況チャンネル ID の補足文・編集・削除 (インライン確認) を持つ。
 * RuleCard (キーワード録画) と同じ構成。
 */
export default function MappingCard(props: Props) {
  const [confirming, setConfirming] = useState(false);
  const mapping = props.mapping;
  const service = props.channel?.services[0];
  const channelName = props.channel?.name ?? mapping.channel;

  return (
    <ListRow
      leading={
        <>
          <ToggleSwitch
            checked={mapping.enabled}
            label={t(mapping.enabled ? "liveComment.card.disable" : "liveComment.card.enable", {
              channel: channelName,
            })}
            disabled={props.disabled}
            onToggle={props.onToggle}
          />
          {service && <ChannelBadge service={service} size="xs" />}
        </>
      }
      title={channelName}
      caption={mappingCaption(mapping)}
      trailing={
        confirming ? (
          <>
            <span className={styles.confirmText}>{t("liveComment.card.confirm")}</span>
            <Button variant="danger" size="sm" disabled={props.disabled} onClick={props.onRemove}>
              {t("liveComment.card.confirmRemove")}
            </Button>
            <Button size="sm" onClick={() => setConfirming(false)}>
              {t("liveComment.card.confirmCancel")}
            </Button>
          </>
        ) : (
          <>
            <IconButton
              icon="pencil"
              label={t("liveComment.card.edit")}
              disabled={props.disabled}
              onClick={props.onEdit}
            />
            <IconButton
              icon="trash-2"
              label={t("liveComment.card.remove")}
              danger
              disabled={props.disabled}
              onClick={() => setConfirming(true)}
            />
          </>
        )
      }
    />
  );
}
