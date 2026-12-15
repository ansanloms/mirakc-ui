import type { LiveCommentMapping } from "../../../lib/api/live-comment-settings.ts";
import type { ChannelGroup } from "../../../lib/service.ts";
import { commentSourceLabel } from "../../../lib/comment-source.ts";
import ToggleSwitch from "../../atoms/ToggleSwitch.tsx";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import ListRow from "../../molecules/ListRow.tsx";
import RowActions from "../../molecules/RowActions.tsx";
import { t } from "../../../locales/i18n.ts";

type Props = {
  /** 表示する割り当て。 */
  mapping: LiveCommentMapping;

  /** mapping.channel に対応するチャンネル (バッジ・チャンネル名の表示に使う)。 */
  channel?: ChannelGroup;

  /** 有効/停止を切り替える。 */
  onToggle: () => void;

  /** 編集モーダルを開く。 */
  onEdit: () => void;

  /** 割り当てを削除する (ゴミ箱を押したとき。確認は template のダイアログが出す)。 */
  onRemove: () => void;

  /** 更新処理中などで操作を受け付けない状態。 */
  disabled?: boolean;
};

/** 一覧の補足の文。「<取得元> <ID>」に、停止なら「停止中」を「・」(common.separator.caption) でつなぐ。 */
function mappingCaption(mapping: LiveCommentMapping): string {
  const parts = [
    t("liveComment.card.assignment", {
      source: commentSourceLabel(mapping.source),
      id: mapping.channelId,
    }),
  ];
  if (!mapping.enabled) {
    parts.push(t("liveComment.card.off"));
  }
  return parts.join(t("common.separator.caption"));
}

/**
 * 実況コメント割り当ての行。有効/停止スイッチ・チャンネル (バッジ + 名前)・
 * 取得元と実況チャンネル ID の補足文・編集・削除 (確認は template のダイアログ) を持つ。
 * RuleRow (キーワード録画) と同じ構成。
 */
export default function MappingRow(props: Props) {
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
          {service && <ChannelBadge service={service} size="sm" />}
        </>
      }
      title={channelName}
      caption={mappingCaption(mapping)}
      trailing={
        <RowActions
          editLabel={t("liveComment.card.edit")}
          removeLabel={t("liveComment.card.remove")}
          disabled={props.disabled}
          onEdit={props.onEdit}
          onRemove={props.onRemove}
        />
      }
    />
  );
}
