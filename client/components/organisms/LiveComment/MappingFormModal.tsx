import { useRef } from "react";
import { useForm } from "@tanstack/react-form";
import * as v from "valibot";
import {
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
import Dialog from "../../molecules/Dialog.tsx";
import Input from "../../atoms/Input.tsx";
import Select from "../../atoms/Select.tsx";
import Field from "../../molecules/Field.tsx";
import FieldGroup from "../../molecules/FieldGroup.tsx";
import FormDialogFooter from "../../molecules/FormDialogFooter.tsx";
import { t } from "../../../locales/i18n.ts";
import styles from "./MappingFormModal.module.css";

/** フォームの値 (channelId は未検証の入力値)。 */
type FormValue = { channel: string; source: LiveCommentSourceId; channelId: string };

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
};

/** form の値を API 入力にする。channel と ID を trim する。 */
function toInput(value: FormValue, enabled: boolean): LiveCommentMappingInput {
  return {
    channel: value.channel.trim(),
    source: value.source,
    channelId: value.channelId.trim(),
    enabled,
  };
}

/** 入力を検証し、保存可否と、ID の入力済みでの形式不正を返す。 */
function validate(value: FormValue) {
  const result = v.safeParse(liveCommentMappingInputSchema, toInput(value, true));
  const formatInvalid =
    value.channelId.trim() !== "" &&
    (result.issues ?? []).some((issue) => v.getDotPath(issue) === "channelId");
  return { valid: result.success, formatInvalid };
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
 * 実況コメント割り当ての登録・編集モーダル。チャンネル (単一選択) と、
 * 取得元とその実況チャンネル ID を 1 組入力する。
 *
 * フォーム状態は @tanstack/react-form に集約する (RuleFormModal と同方針)。
 */
export default function MappingFormModal(props: Props) {
  const initial = props.initial;
  const channelRef = useRef<HTMLSelectElement>(null);

  const form = useForm({
    defaultValues: {
      channel: initial?.channel ?? "",
      source: (initial?.source ?? LIVE_COMMENT_SOURCE_IDS[0]) as LiveCommentSourceId,
      channelId: initial?.channelId ?? "",
    } satisfies FormValue,
    onSubmit: ({ value }) => {
      if (!validate(value).valid || props.busy) {
        return;
      }
      props.onSave(toInput(value, initial?.enabled ?? true));
    },
  });

  return (
    <Dialog
      open={props.open}
      onClose={props.onClose}
      initialFocusRef={channelRef}
      title={initial ? t("liveComment.modal.titleEdit") : t("liveComment.modal.titleNew")}
      form={{
        onSubmit: (event) => {
          event.preventDefault();
          event.stopPropagation();
          form.handleSubmit();
        },
      }}
      footer={
        <form.Subscribe selector={(s) => s.values}>
          {(values) => (
            <FormDialogFooter
              cancelLabel={t("liveComment.modal.cancel")}
              saveLabel={t("liveComment.modal.save")}
              saveDisabled={!validate(values).valid || props.busy}
              error={props.error}
              onCancel={props.onClose}
            />
          )}
        </form.Subscribe>
      }
    >
      <form.Field name="channel">
        {(field) => (
          <Field label={t("liveComment.modal.channel")}>
            {(control) => (
              <Select
                ref={channelRef}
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

      <form.Subscribe selector={(s) => s.values}>
        {(values) => (
          <FieldGroup label={t("liveComment.modal.assignments")}>
            <div className={styles.row}>
              <Select
                className={styles.source}
                value={values.source}
                aria-label={t("liveComment.modal.sourceLabel")}
                onChange={(e) =>
                  form.setFieldValue("source", e.target.value as LiveCommentSourceId)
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
                invalid={validate(values).formatInvalid}
                value={values.channelId}
                placeholder={t(`liveComment.modal.idPlaceholder.${values.source}`)}
                spellCheck={false}
                aria-label={t("liveComment.modal.idLabel")}
                onChange={(e) => form.setFieldValue("channelId", e.target.value)}
              />
            </div>
            {validate(values).formatInvalid && (
              <p className={styles.error}>{t("liveComment.modal.error.format")}</p>
            )}
          </FieldGroup>
        )}
      </form.Subscribe>
    </Dialog>
  );
}
