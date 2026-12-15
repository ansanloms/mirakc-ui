import { useId } from "react";
import { useForm } from "@tanstack/react-form";
import * as v from "valibot";
import { keywordRuleInputSchema } from "../../../../server/lib/schemas/keyword-rules.ts";
import { matchesKeywordRule } from "../../../../server/lib/keyword-rules.ts";
import type { KeywordRule, KeywordRuleInput } from "../../../lib/api/keyword-rules.ts";
import type { UpcomingProgram } from "../../../lib/keyword-preview.ts";
import { GENRES, genreVars } from "../../../lib/genre.ts";
import { CHANNEL_TYPES, type ChannelGroup, channelTypeLabel } from "../../../lib/service.ts";
import {
  dateOf,
  formatHm,
  formatMd,
  formatWeekday,
  localEndOfDay,
  localStartOfDay,
} from "../../../lib/datetime.ts";
import Icon from "../../atoms/Icon.tsx";
import Button from "../../atoms/Button.tsx";
import Input from "../../atoms/Input.tsx";
import Chip from "../../atoms/Chip.tsx";
import Dialog from "../../molecules/Dialog.tsx";
import Field from "../../molecules/Field.tsx";
import ChannelBadge from "../../atoms/ChannelBadge.tsx";
import { t } from "../../../locales/i18n.ts";
import styles from "./RuleFormModal.module.css";

type Props = {
  /** 表示状況。 */
  open: boolean;

  /** 編集対象。未指定なら新規登録。 */
  initial?: KeywordRule;

  /** キーワードの初期値。編集対象が無い (新規登録の) ときだけ使う。 */
  defaultKeyword?: string;

  /** チャンネル選択肢にするチャンネル一覧。 */
  channels: ChannelGroup[];

  /** 一致プレビューの対象 (今後 7 日間の番組)。 */
  upcoming: UpcomingProgram[];

  /** 保存処理中などで送信を受け付けない状態。 */
  busy?: boolean;

  /** 保存の失敗の文言。渡すとフッタの上に出す (トーストはダイアログの下に隠れるため)。 */
  error?: string;

  /** 入力内容で保存する。 */
  onSave: (input: KeywordRuleInput) => void;

  /** モーダルを閉じる。 */
  onClose: () => void;

  /** 閉じる動きが終わったとき。`Dialog` の `onClosed` へ通す。 */
  onClosed?: () => void;
};

const PREVIEW_LIMIT = 5;

type FormValue = {
  keyword: string;
  from: string;
  to: string;
  channels: string[];
  genres: number[];
};

/** form の値を API 入力にする。日付は当日の 00:00:00 / 23:59:59 (ローカル TZ オフセット付き) に補う。 */
function toInput(
  value: FormValue,
  enabled: boolean,
): KeywordRuleInput & { channels: string[]; genres: number[] } {
  return {
    keyword: value.keyword.trim(),
    from: value.from === "" ? undefined : localStartOfDay(value.from),
    to: value.to === "" ? undefined : localEndOfDay(value.to),
    channels: value.channels,
    genres: value.genres,
    enabled,
  };
}

/** 入力を検証する。保存可否と、期間の前後関係の不正を返す。 */
function validate(value: FormValue) {
  const result = v.safeParse(keywordRuleInputSchema, toInput(value, true));
  return {
    valid: result.success,
    periodBad: (result.issues ?? []).some((issue) => v.getDotPath(issue) === "to"),
  };
}

/**
 * キーワード自動録画ルールの登録・編集モーダル。キーワード (必須)・期間・
 * チャンネル・ジャンルを入力し、条件に一致する番組のライブプレビューを出す。
 * 一致判定は録画ジョブと同じ matchesKeywordRule を使う。
 *
 * フォーム状態は @tanstack/react-form の useForm に集約する。各入力は
 * form.Field で value/onChange をバインドし、プレビュー・保存可否などの
 * 派生状態は form.Subscribe で values を購読して導出する。
 */
export default function RuleFormModal(props: Props) {
  const initial = props.initial;
  const periodErrorId = useId();
  const periodLabelId = useId();
  const channelsLabelId = useId();
  const genresLabelId = useId();

  const form = useForm({
    defaultValues: {
      keyword: initial?.keyword ?? props.defaultKeyword ?? "",
      // API 上は TZ 付き日時だが UI は日付ピッカーのため日付部分だけを保持する。
      from: dateOf(initial?.from),
      to: dateOf(initial?.to),
      channels: (initial?.channels ?? []) as string[],
      genres: (initial?.genres ?? []) as number[],
    },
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
      onClosed={props.onClosed}
      title={initial ? t("keyword.modal.titleEdit") : t("keyword.modal.titleNew")}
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
            <Button onClick={props.onClose}>{t("keyword.modal.cancel")}</Button>
            <form.Subscribe selector={(s) => s.values}>
              {(values) => (
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!validate(values).valid || props.busy}
                >
                  {t("keyword.modal.save")}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </div>
      }
    >
      <form.Field name="keyword">
        {(field) => (
          <Field label={t("keyword.modal.keyword")} hint={t("keyword.modal.lead")}>
            {(control) => (
              <Input
                {...control}
                type="text"
                value={field.state.value}
                placeholder={t("keyword.modal.keywordPlaceholder")}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </Field>
        )}
      </form.Field>

      <form.Field name="channels">
        {(field) => {
          const selected = field.state.value;
          const toggle = (id: string) =>
            field.handleChange(
              selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id],
            );
          return (
            <div className={styles.group} role="group" aria-labelledby={channelsLabelId}>
              <div className={styles.fieldHead}>
                <span id={channelsLabelId} className={styles.label}>
                  {t("keyword.modal.channels")}
                </span>
                {selected.length > 0 && (
                  <Button
                    variant="quiet"
                    size="sm"
                    aria-label={t("keyword.modal.clearSelectionOf", {
                      label: t("keyword.modal.channels"),
                    })}
                    onClick={() => field.handleChange([])}
                  >
                    {t("keyword.modal.clearSelection")}
                  </Button>
                )}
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
                        <Chip
                          key={channel.id}
                          selected={selected.includes(channel.id)}
                          onClick={() => toggle(channel.id)}
                        >
                          {channel.services[0] && (
                            <ChannelBadge service={channel.services[0]} size="xs" />
                          )}
                          <span className={styles.channelName}>{channel.name}</span>
                        </Chip>
                      ))}
                    </div>
                  </div>
                );
              })}
              <p className={styles.hint}>{t("keyword.modal.channelsHint")}</p>
            </div>
          );
        }}
      </form.Field>

      <form.Field name="genres">
        {(field) => {
          const selected = field.state.value;
          const toggle = (lv1: number) =>
            field.handleChange(
              selected.includes(lv1) ? selected.filter((x) => x !== lv1) : [...selected, lv1],
            );
          return (
            <div className={styles.group} role="group" aria-labelledby={genresLabelId}>
              <div className={styles.fieldHead}>
                <span id={genresLabelId} className={styles.label}>
                  {t("keyword.modal.genres")}
                </span>
                {selected.length > 0 && (
                  <Button
                    variant="quiet"
                    size="sm"
                    aria-label={t("keyword.modal.clearSelectionOf", {
                      label: t("keyword.modal.genres"),
                    })}
                    onClick={() => field.handleChange([])}
                  >
                    {t("keyword.modal.clearSelection")}
                  </Button>
                )}
              </div>
              <div className={styles.genrePick}>
                {GENRES.map((genre) => {
                  const on = selected.includes(genre.lv1);
                  const v = genreVars(genre.key);
                  return (
                    <Chip
                      key={genre.lv1}
                      selected={on}
                      dotColor={v.strong}
                      onClick={() => toggle(genre.lv1)}
                    >
                      {t(`genre.${genre.key}`)}
                    </Chip>
                  );
                })}
              </div>
              <p className={styles.hint}>{t("keyword.modal.genresHint")}</p>
            </div>
          );
        }}
      </form.Field>

      <form.Subscribe selector={(s) => s.values}>
        {(values) => {
          const { from, to } = values;
          const { periodBad } = validate(values);
          return (
            <div className={styles.group} role="group" aria-labelledby={periodLabelId}>
              <div className={styles.fieldHead}>
                <span id={periodLabelId} className={styles.label}>
                  {t("keyword.modal.period")}
                </span>
                {(from !== "" || to !== "") && (
                  <Button
                    variant="quiet"
                    size="sm"
                    onClick={() => {
                      form.setFieldValue("from", "");
                      form.setFieldValue("to", "");
                    }}
                  >
                    {t("keyword.modal.clear")}
                  </Button>
                )}
              </div>
              <div className={styles.periodRow}>
                <form.Field name="from">
                  {(field) => (
                    <div className={styles.dateField}>
                      <Input
                        type="date"
                        value={field.state.value}
                        aria-label={t("keyword.modal.from")}
                        onChange={(event) => field.handleChange(event.target.value)}
                      />
                    </div>
                  )}
                </form.Field>
                <span className={styles.periodSep}>{t("keyword.modal.periodSep")}</span>
                <form.Field name="to">
                  {(field) => (
                    <div className={styles.dateField}>
                      <Input
                        type="date"
                        value={field.state.value}
                        aria-label={t("keyword.modal.to")}
                        invalid={periodBad}
                        aria-describedby={periodBad ? periodErrorId : undefined}
                        onChange={(event) => field.handleChange(event.target.value)}
                      />
                    </div>
                  )}
                </form.Field>
              </div>
              {periodBad ? (
                <p id={periodErrorId} className={styles.error}>
                  {t("keyword.modal.periodError")}
                </p>
              ) : (
                <p className={styles.hint}>{t("keyword.modal.periodHint")}</p>
              )}
            </div>
          );
        }}
      </form.Subscribe>

      <form.Subscribe selector={(s) => s.values}>
        {(values) => {
          const draft = toInput(values, true);
          const normalized = draft.keyword;
          const matches =
            normalized === ""
              ? []
              : props.upcoming.filter((entry) => matchesKeywordRule(draft, entry.target));
          return (
            <div className={styles.preview}>
              <div className={styles.previewHead}>
                <Icon name="search" size={14} />
                <span>{t("keyword.modal.preview.title")}</span>
                <span
                  className={`${styles.previewCount} ${
                    matches.length === 0 ? styles.previewZero : ""
                  }`}
                >
                  {normalized === ""
                    ? "—"
                    : t("keyword.modal.preview.count", {
                        count: matches.length,
                      })}
                </span>
              </div>
              {normalized === "" ? (
                <div className={styles.previewEmpty}>{t("keyword.modal.preview.noKeyword")}</div>
              ) : matches.length === 0 ? (
                <div className={styles.previewEmpty}>{t("keyword.modal.preview.noMatch")}</div>
              ) : (
                <ul className={styles.previewList}>
                  {matches.slice(0, PREVIEW_LIMIT).map((entry) => (
                    <li key={entry.program.id} className={styles.previewRow}>
                      <span className={styles.previewWhen}>
                        {formatMd(entry.program.startAt)}({formatWeekday(entry.program.startAt)}){" "}
                        {formatHm(entry.program.startAt)}
                      </span>
                      {entry.service && <ChannelBadge service={entry.service} size="xs" />}
                      <span className={styles.previewTitle}>{entry.program.name}</span>
                    </li>
                  ))}
                  {matches.length > PREVIEW_LIMIT && (
                    <li className={styles.previewMore}>
                      {t("keyword.modal.preview.more", {
                        count: matches.length - PREVIEW_LIMIT,
                      })}
                    </li>
                  )}
                </ul>
              )}
            </div>
          );
        }}
      </form.Subscribe>
    </Dialog>
  );
}
