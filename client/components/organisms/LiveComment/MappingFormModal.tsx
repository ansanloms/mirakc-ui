import { useForm } from "@tanstack/react-form";
import * as v from "valibot";
import {
  duplicateAssignments,
  liveCommentMappingInputSchema,
  LIVE_COMMENT_SOURCE_IDS,
  type LiveCommentSourceId,
} from "../../../../server/lib/schemas/live-comment-settings.ts";
import type {
  LiveCommentMapping,
  LiveCommentMappingInput,
} from "../../../lib/api/live-comment-settings.ts";
import { CHANNEL_TYPES, type ChannelGroup, channelTypeLabel } from "../../../lib/service.ts";
import { commentSourceLabel } from "../../../lib/comment-source.ts";
import Modal from "../../atoms/Modal.tsx";
import Icon from "../../atoms/Icon.tsx";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import { t } from "../../../locales/i18n.ts";
import styles from "./MappingFormModal.module.css";

/** フォームが扱う 1 行の割り当て (channelId は未検証の入力値)。 */
type AssignmentRow = { source: LiveCommentSourceId; channelId: string };

type Props = {
  /** 表示状況。 */
  open: boolean;

  /** 編集対象。未指定なら新規登録。 */
  initial?: LiveCommentMapping;

  /** チャンネル選択肢にするチャンネル一覧。 */
  channels: ChannelGroup[];

  /** 保存処理中などで送信を受け付けない状態。 */
  busy?: boolean;

  /** 入力内容で保存する。 */
  onSave: (input: LiveCommentMappingInput) => void;

  /** モーダルを閉じる。 */
  onClose: () => void;
};

/**
 * form の値を API 入力にする。空 ID の行を落とし、ID を trim する。
 * origins[n] は入力の n 番目の割り当てが元の何行目かを指す (issue の path と行の対応用)。
 */
function toInput(
  value: { channel: string; assignments: AssignmentRow[] },
  enabled: boolean,
): { input: LiveCommentMappingInput; origins: number[] } {
  const assignments: AssignmentRow[] = [];
  const origins: number[] = [];
  value.assignments.forEach((row, index) => {
    const channelId = row.channelId.trim();
    if (channelId !== "") {
      assignments.push({ source: row.source, channelId });
      origins.push(index);
    }
  });
  return { input: { channel: value.channel.trim(), assignments, enabled }, origins };
}

/** 入力を検証し、保存可否と、形式不正・重複の行番号 (元の行) を返す。 */
function validate(value: { channel: string; assignments: AssignmentRow[] }) {
  const { input, origins } = toInput(value, true);
  const result = v.safeParse(liveCommentMappingInputSchema, input);
  const invalid = new Set<number>();
  for (const issue of result.issues ?? []) {
    const match = /^assignments\.(\d+)\.channelId$/.exec(v.getDotPath(issue) ?? "");
    if (match) {
      invalid.add(origins[Number(match[1])]);
    }
  }
  const duplicates = duplicateAssignments(input.assignments ?? []);
  const duplicateRows = new Set(
    (input.assignments ?? []).flatMap((a, i) => (duplicates.includes(a) ? [origins[i]] : [])),
  );
  return {
    valid: result.success,
    invalid,
    duplicateRows,
    duplicateIds: [...new Set(duplicates.map((a) => a.channelId))],
  };
}

/**
 * 実況コメント割り当ての登録・編集モーダル。チャンネル (単一選択) を選び、
 * 取得元ごとの実況チャンネル ID を 0 個以上割り当てる。
 *
 * フォーム状態は @tanstack/react-form に集約する (RuleFormModal と同方針)。
 */
export default function MappingFormModal(props: Props) {
  const initial = props.initial;

  const form = useForm({
    defaultValues: {
      channel: initial?.channel ?? "",
      assignments: (initial?.assignments ?? []).map((a) => ({
        source: a.source,
        channelId: a.channelId,
      })) as AssignmentRow[],
    },
    onSubmit: ({ value }) => {
      if (!validate(value).valid || props.busy) {
        return;
      }
      props.onSave(toInput(value, initial?.enabled ?? true).input);
    },
  });

  return (
    <Modal open={props.open} onClose={props.onClose}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          form.handleSubmit();
        }}
      >
        <div className={styles.body}>
          <h2 className={styles.title}>
            {initial ? t("liveComment.modal.titleEdit") : t("liveComment.modal.titleNew")}
          </h2>
          <p className={styles.lead}>{t("liveComment.modal.lead")}</p>

          <form.Field name="channel">
            {(field) => (
              <div className={styles.field}>
                <div className={styles.fieldHead}>
                  <span className={styles.fieldLabel}>{t("liveComment.modal.channel")}</span>
                  <span className={styles.reqTag}>{t("liveComment.modal.channelRequired")}</span>
                  <span className={styles.fieldHint}>{t("liveComment.modal.channelHint")}</span>
                </div>
                {CHANNEL_TYPES.map((channelType) => {
                  const group = props.channels.filter((channel) => channel.type === channelType);
                  if (group.length === 0) {
                    return null;
                  }
                  return (
                    <div key={channelType} className={styles.bandGroup}>
                      <div className={styles.bandLabel}>{channelTypeLabel(channelType)}</div>
                      <div className={styles.channelGrid}>
                        {group.map((channel) => (
                          <button
                            type="button"
                            key={channel.id}
                            className={`${styles.channelOption} ${
                              field.state.value === channel.id ? styles.channelOn : ""
                            }`}
                            onClick={() => field.handleChange(channel.id)}
                          >
                            {channel.services[0] && (
                              <ChannelBadge service={channel.services[0]} size="xs" />
                            )}
                            <span className={styles.channelName}>{channel.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </form.Field>

          <form.Field name="assignments">
            {(field) => {
              const rows = field.state.value;
              const change = (index: number, patch: Partial<AssignmentRow>) =>
                field.handleChange(
                  rows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
                );
              const add = () =>
                field.handleChange([
                  ...rows,
                  { source: LIVE_COMMENT_SOURCE_IDS[0], channelId: "" },
                ]);
              const removeAt = (index: number) =>
                field.handleChange(rows.filter((_, i) => i !== index));

              const { invalid, duplicateRows, duplicateIds } = validate({
                channel: "",
                assignments: rows,
              });

              return (
                <div className={styles.field}>
                  <div className={styles.fieldHead}>
                    <span className={styles.fieldLabel}>{t("liveComment.modal.assignments")}</span>
                    <span className={styles.optTag}>
                      {t("liveComment.modal.assignmentsOptional")}
                    </span>
                  </div>

                  {rows.length === 0 ? (
                    <div className={styles.empty}>{t("liveComment.modal.assignmentsEmpty")}</div>
                  ) : (
                    <div className={styles.rows}>
                      {rows.map((row, index) => {
                        const bad = invalid.has(index) || duplicateRows.has(index);
                        return (
                          <div key={index} className={styles.row}>
                            <select
                              className={styles.sourceSelect}
                              value={row.source}
                              aria-label={t("liveComment.modal.sourceLabel")}
                              onChange={(e) =>
                                change(index, {
                                  source: e.target.value as LiveCommentSourceId,
                                })
                              }
                            >
                              {LIVE_COMMENT_SOURCE_IDS.map((source) => (
                                <option key={source} value={source}>
                                  {commentSourceLabel(source)}
                                </option>
                              ))}
                            </select>
                            <span className={styles.separator}>:</span>
                            <input
                              className={`${styles.idInput} ${bad ? styles.idBad : ""}`}
                              value={row.channelId}
                              placeholder={t(`liveComment.modal.idPlaceholder.${row.source}`)}
                              spellCheck={false}
                              aria-label={t("liveComment.modal.idLabel")}
                              onChange={(e) => change(index, { channelId: e.target.value })}
                            />
                            <button
                              type="button"
                              className={styles.rowButton}
                              aria-label={t("liveComment.modal.removeAssignment")}
                              title={t("liveComment.modal.removeAssignment")}
                              onClick={() => removeAt(index)}
                            >
                              <Icon name="minus" size={15} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <button type="button" className={styles.addRow} onClick={add}>
                    <Icon name="plus" size={15} />
                    {t("liveComment.modal.addAssignment")}
                  </button>

                  {invalid.size > 0 && (
                    <p className={styles.fieldError}>
                      {t("liveComment.modal.error.format", {
                        count: invalid.size,
                      })}
                    </p>
                  )}
                  {duplicateIds.length > 0 && (
                    <p className={styles.fieldError}>
                      {t("liveComment.modal.error.duplicate", {
                        ids: duplicateIds.join(", "),
                      })}
                    </p>
                  )}
                </div>
              );
            }}
          </form.Field>
        </div>

        <div className={styles.foot}>
          <form.Subscribe selector={(s) => s.values}>
            {(values) => (
              <button
                type="submit"
                className={styles.save}
                disabled={!validate(values).valid || props.busy}
              >
                <Icon name={initial ? "save" : "plus"} size={16} />
                {initial ? t("liveComment.modal.saveEdit") : t("liveComment.modal.save")}
              </button>
            )}
          </form.Subscribe>
          <button type="button" className={styles.cancel} onClick={props.onClose}>
            {t("liveComment.modal.cancel")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
