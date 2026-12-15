import { useId } from "react";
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
import {
  CHANNEL_TYPES,
  type ChannelGroup,
  channelTypeLabel,
  serviceNumber,
} from "../../../lib/service.ts";
import { commentSourceLabel } from "../../../lib/comment-source.ts";
import Button from "../../atoms/Button.tsx";
import Dialog from "../../molecules/Dialog.tsx";
import IconButton from "../../atoms/IconButton.tsx";
import Input from "../../atoms/Input.tsx";
import Select from "../../atoms/Select.tsx";
import Field from "../../molecules/Field.tsx";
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

  /** 保存の失敗の文言。渡すとフッタの上に出す (トーストはダイアログの下に隠れるため)。 */
  error?: string;

  /** 入力内容で保存する。 */
  onSave: (input: LiveCommentMappingInput) => void;

  /** モーダルを閉じる。 */
  onClose: () => void;

  /** 閉じる動きが終わったとき。`Dialog` の `onClosed` へ通す。 */
  onClosed?: () => void;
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

/** チャンネルの選択肢。放送波ごとに束ね、項目は「局番号 局名」にする。一覧に無い選択中の値も残す。 */
function channelOptions(channels: ChannelGroup[], selected: string) {
  const known = new Set(channels.map((channel) => channel.id));
  return (
    <>
      {selected !== "" && !known.has(selected) && <option value={selected}>{selected}</option>}
      {CHANNEL_TYPES.map((channelType) => {
        const group = channels.filter((channel) => channel.type === channelType);
        if (group.length === 0) {
          return null;
        }
        return (
          <optgroup key={channelType} label={channelTypeLabel(channelType)}>
            {group.map((channel) => (
              <option key={channel.id} value={channel.id}>
                {channel.services[0]
                  ? `${serviceNumber(channel.services[0])} ${channel.name}`
                  : channel.name}
              </option>
            ))}
          </optgroup>
        );
      })}
    </>
  );
}

/**
 * 実況コメント割り当ての登録・編集モーダル。チャンネル (単一選択) を選び、
 * 取得元ごとの実況チャンネル ID を 0 個以上割り当てる。
 *
 * フォーム状態は @tanstack/react-form に集約する (RuleFormModal と同方針)。
 */
export default function MappingFormModal(props: Props) {
  const initial = props.initial;
  const groupId = useId();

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
    <Dialog
      open={props.open}
      onClose={props.onClose}
      onClosed={props.onClosed}
      title={initial ? t("liveComment.modal.titleEdit") : t("liveComment.modal.titleNew")}
      form={{
        onSubmit: (event) => {
          event.preventDefault();
          event.stopPropagation();
          form.handleSubmit();
        },
      }}
      footer={
        <div className={styles.footer}>
          {props.error !== undefined && (
            <p className={styles.saveError} role="alert">
              {props.error}
            </p>
          )}
          <div className={styles.actions}>
            <Button onClick={props.onClose}>{t("liveComment.modal.cancel")}</Button>
            <form.Subscribe selector={(s) => s.values}>
              {(values) => (
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!validate(values).valid || props.busy}
                >
                  {t("liveComment.modal.save")}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </div>
      }
    >
      <form.Field name="channel">
        {(field) => (
          <Field label={t("liveComment.modal.channel")}>
            {(control) => (
              <Select
                id={control.id}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              >
                <option value="" disabled>
                  {t("liveComment.modal.channelPlaceholder")}
                </option>
                {channelOptions(props.channels, field.state.value)}
              </Select>
            )}
          </Field>
        )}
      </form.Field>

      <form.Field name="assignments">
        {(field) => {
          const rows = field.state.value;
          const change = (index: number, patch: Partial<AssignmentRow>) =>
            field.handleChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
          const add = () =>
            field.handleChange([...rows, { source: LIVE_COMMENT_SOURCE_IDS[0], channelId: "" }]);
          const removeAt = (index: number) =>
            field.handleChange(rows.filter((_, i) => i !== index));

          const { invalid, duplicateRows, duplicateIds } = validate({
            channel: "",
            assignments: rows,
          });

          return (
            <div className={styles.group} role="group" aria-labelledby={groupId}>
              <span id={groupId} className={styles.label}>
                {t("liveComment.modal.assignments")}
              </span>

              {rows.map((row, index) => (
                <div key={index} className={styles.row}>
                  <Select
                    className={styles.source}
                    value={row.source}
                    aria-label={t("liveComment.modal.sourceLabel")}
                    onChange={(e) =>
                      change(index, { source: e.target.value as LiveCommentSourceId })
                    }
                  >
                    {LIVE_COMMENT_SOURCE_IDS.map((source) => (
                      <option key={source} value={source}>
                        {commentSourceLabel(source)}
                      </option>
                    ))}
                  </Select>
                  <Input
                    mono
                    className={styles.id}
                    invalid={invalid.has(index) || duplicateRows.has(index)}
                    value={row.channelId}
                    placeholder={t(`liveComment.modal.idPlaceholder.${row.source}`)}
                    spellCheck={false}
                    aria-label={t("liveComment.modal.idLabel")}
                    onChange={(e) => change(index, { channelId: e.target.value })}
                  />
                  <IconButton
                    icon="trash-2"
                    label={t("liveComment.modal.removeAssignment")}
                    title={t("liveComment.modal.removeAssignment")}
                    danger
                    onClick={() => removeAt(index)}
                  />
                </div>
              ))}

              <Button variant="quiet" icon="plus" className={styles.add} onClick={add}>
                {t("liveComment.modal.addAssignment")}
              </Button>

              {invalid.size > 0 && (
                <p className={styles.error}>
                  {t("liveComment.modal.error.format", { count: invalid.size })}
                </p>
              )}
              {duplicateIds.length > 0 && (
                <p className={styles.error}>
                  {t("liveComment.modal.error.duplicate", { ids: duplicateIds.join(", ") })}
                </p>
              )}
            </div>
          );
        }}
      </form.Field>
    </Dialog>
  );
}
