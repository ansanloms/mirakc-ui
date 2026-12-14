import { useState } from "react";
import type { KeywordRule } from "../../../lib/api/keyword-rules.ts";
import { type ChannelGroup, sortChannelGroups } from "../../../lib/service.ts";
import { genreByLv1, genreLabel } from "../../../lib/genre.ts";
import Button from "../../atoms/Button.tsx";
import IconButton from "../../atoms/IconButton.tsx";
import ToggleSwitch from "../../atoms/ToggleSwitch.tsx";
import ListRow from "../../molecules/ListRow.tsx";
import { t } from "../../../locales/i18n.ts";
import styles from "./RuleCard.module.css";

type Props = {
  /** 表示するルール。 */
  rule: KeywordRule;

  /** チャンネル名の表示に使うチャンネル一覧。 */
  channels: ChannelGroup[];

  /** 今後 7 日間の一致番組数。 */
  matchCount: number;

  /** 有効/停止を切り替える。 */
  onToggle: () => void;

  /** 編集モーダルを開く。 */
  onEdit: () => void;

  /** ルールを削除する (インライン確認の「削除」確定時)。 */
  onRemove: () => void;

  /** 更新処理中などで操作を受け付けない状態。 */
  disabled?: boolean;
};

/** RFC 3339 日時 (または ISO 日付) を M/D 表記にする。日付部分のみを見る。 */
function isoToShort(iso: string): string {
  const [, month, day] = iso.slice(0, 10).split("-").map(Number);
  return `${month}/${day}`;
}

function periodLabel(rule: KeywordRule): string | null {
  if (rule.from !== undefined && rule.to !== undefined) {
    return t("keyword.card.periodRange", {
      from: isoToShort(rule.from),
      to: isoToShort(rule.to),
    });
  }
  if (rule.from !== undefined) {
    return t("keyword.card.periodFrom", { from: isoToShort(rule.from) });
  }
  if (rule.to !== undefined) {
    return t("keyword.card.periodTo", { to: isoToShort(rule.to) });
  }
  return null;
}

/**
 * 一覧の補足の文。期間・チャンネル・ジャンルを「・」(common.separator.caption) でつなぎ、条件が無ければ
 * 「すべてのチャンネル」。有効なら一致件数、停止なら「停止中」を後ろに付ける。
 */
function ruleCaption(rule: KeywordRule, channels: ChannelGroup[], matchCount: number) {
  const parts: string[] = [];

  const period = periodLabel(rule);
  if (period !== null) {
    parts.push(period);
  }

  if (rule.channels.length > 0) {
    // 先頭の名前は一覧にある局から取り、1 つも無ければ生の id を使う。数は rule.channels の件数。
    const selected = sortChannelGroups(
      rule.channels
        .map((id) => channels.find((channel) => channel.id === id))
        .filter((channel): channel is ChannelGroup => channel !== undefined),
    );
    const first = selected.length > 0 ? selected[0].name : rule.channels[0];
    parts.push(
      rule.channels.length === 1
        ? first
        : t("keyword.card.channelsMore", { name: first, count: rule.channels.length - 1 }),
    );
  }

  // 同じキーに丸まる lv1 (12..15 → other) を重複表示しない。
  const genreKeys = [...new Set(rule.genres.map((lv1) => genreByLv1(lv1).key))];
  if (genreKeys.length > 0) {
    parts.push(genreKeys.map((key) => genreLabel(key)).join(t("common.separator.list")));
  }

  if (parts.length === 0) {
    parts.push(t("keyword.card.allChannels"));
  }

  parts.push(
    rule.enabled ? t("keyword.card.matches", { count: matchCount }) : t("keyword.card.off"),
  );
  return parts.join(t("common.separator.caption"));
}

/**
 * キーワード自動録画ルールのカード。有効/停止トグル・条件の補足文・一致件数・
 * 編集・削除 (インライン確認) を持つ。
 */
export default function RuleCard(props: Props) {
  const [confirming, setConfirming] = useState(false);
  const rule = props.rule;

  return (
    <ListRow
      leading={
        <ToggleSwitch
          checked={rule.enabled}
          label={t(rule.enabled ? "keyword.card.disable" : "keyword.card.enable", {
            keyword: rule.keyword,
          })}
          disabled={props.disabled}
          onToggle={props.onToggle}
        />
      }
      title={rule.keyword}
      caption={ruleCaption(rule, props.channels, props.matchCount)}
      trailing={
        confirming ? (
          <>
            <span className={styles.confirmText}>{t("keyword.card.confirm")}</span>
            <Button variant="danger" size="sm" disabled={props.disabled} onClick={props.onRemove}>
              {t("keyword.card.confirmRemove")}
            </Button>
            <Button size="sm" onClick={() => setConfirming(false)}>
              {t("keyword.card.confirmCancel")}
            </Button>
          </>
        ) : (
          <>
            <IconButton
              icon="pencil"
              label={t("keyword.card.edit")}
              disabled={props.disabled}
              onClick={props.onEdit}
            />
            <IconButton
              icon="trash-2"
              label={t("keyword.card.remove")}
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
