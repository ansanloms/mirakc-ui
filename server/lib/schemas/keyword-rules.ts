/**
 * キーワード自動録画ルールのスキーマ (内部 API の単一ソース)。
 * OpenAPI の component 名は v.metadata({ ref }) に持つ。
 */
import * as v from "valibot";
import { epochMs, timestamp, uuid } from "./common.ts";

/** RFC 3339 日時文字列を Temporal.Instant にする。不正なら null (オフセット必須)。 */
export function toInstant(value: string): Temporal.Instant | null {
  try {
    return Temporal.Instant.from(value);
  } catch {
    return null;
  }
}

const keywordRuleDescription =
  "キーワード自動録画のルール。\n\n一致した未予約かつ将来の番組を定期ジョブが自動で予約する。";
const keywordRuleInputDescription =
  "キーワード自動録画ルールの登録および更新の入力。\n\nサーバが採番する `id` と `createdAt` を除いた項目で構成する。";

const keyword = v.pipe(
  v.string(),
  v.description("番組名に対して部分一致させるキーワード。大文字小文字は区別しない。"),
);
const from = v.optional(
  timestamp(
    "期間の開始日時。RFC 3339 形式でタイムゾーンを含み、開始日の 00:00:00 を表す。未指定は無制限。",
  ),
);
const to = v.optional(
  timestamp(
    "期間の終了日時。RFC 3339 形式でタイムゾーンを含み、終了日の 23:59:59 を表す。未指定は無制限。",
  ),
);

// 入力用。スキーマの date-time は正規表現だけの検査で実在しない日付を通すため、Temporal でも解釈する。
const keywordInput = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1, "must be a non-empty string"),
  v.description(
    "番組名に対して部分一致させるキーワード。大文字小文字は区別しない。前後の空白は取り除き、空にはできない。",
  ),
);
const instantInput = (base: ReturnType<typeof timestamp>) =>
  v.pipe(
    base,
    v.check((value) => toInstant(value) !== null, "must be an RFC 3339 date-time"),
  );
const fromInput = v.optional(
  instantInput(
    timestamp(
      "期間の開始日時。RFC 3339 形式でタイムゾーンを含み、開始日の 00:00:00 を表す。未指定は無制限。終了日時より後にはできない。",
    ),
  ),
);
const toInput = v.optional(
  instantInput(
    timestamp(
      "期間の終了日時。RFC 3339 形式でタイムゾーンを含み、終了日の 23:59:59 を表す。未指定は無制限。開始日時より前にはできない。",
    ),
  ),
);

const channelsItem = v.string();
const genresItem = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(15));

const keywordRuleEntries = {
  id: uuid("ルールの識別子。"),
  keyword,
  from,
  to,
  channels: v.pipe(
    v.array(channelsItem),
    v.description(
      "対象チャンネルの Mirakurun channel (MirakurunChannel.channel) の配列。空配列は全チャンネルを表す。チャンネル配下の全サービスを横断して対象にする。",
    ),
  ),
  genres: v.pipe(
    v.array(genresItem),
    v.description("対象ジャンルの ARIB lv1 コード (0 から 15) の配列。空配列は全ジャンルを表す。"),
  ),
  enabled: v.pipe(v.boolean(), v.description("有効か停止か。停止中は自動予約の対象から外れる。")),
  createdAt: epochMs("登録日時。epoch ミリ秒。"),
};

export const keywordRuleSchema = v.pipe(
  v.strictObject(keywordRuleEntries),
  v.description(keywordRuleDescription),
  v.metadata({ ref: "KeywordRule" }),
);

/** KV から読み戻す用。ref を持たず、未知キーを許す。 */
export const storedKeywordRuleSchema = v.looseObject(keywordRuleEntries);

export const keywordRuleInputSchema = v.pipe(
  v.strictObject({
    keyword: keywordInput,
    from: fromInput,
    to: toInput,
    channels: v.optional(
      v.pipe(
        v.array(channelsItem),
        v.description(
          "対象チャンネルの Mirakurun channel (MirakurunChannel.channel) の配列。空配列または未指定は全チャンネルを表す。チャンネル配下の全サービスを横断して対象にする。",
        ),
      ),
      () => [],
    ),
    genres: v.optional(
      v.pipe(
        v.array(genresItem),
        v.description(
          "対象ジャンルの ARIB lv1 コード (0 から 15) の配列。空配列または未指定は全ジャンルを表す。",
        ),
      ),
      () => [],
    ),
    enabled: v.optional(
      v.pipe(
        v.boolean(),
        v.description("有効か停止か。停止中は自動予約の対象から外れる。未指定は有効。"),
      ),
      true,
    ),
  }),
  v.forward(
    v.partialCheck(
      [["from"], ["to"]],
      ({ from, to }) => {
        const fromInstant = from === undefined ? null : toInstant(from);
        const toInstantValue = to === undefined ? null : toInstant(to);
        return (
          fromInstant === null ||
          toInstantValue === null ||
          Temporal.Instant.compare(fromInstant, toInstantValue) <= 0
        );
      },
      "must not be before from",
    ),
    ["to"],
  ),
  v.description(keywordRuleInputDescription),
  v.metadata({ ref: "KeywordRuleInput" }),
);

export const requestPostKeywordRulesSchema = v.pipe(
  v.intersect([keywordRuleInputSchema]),
  v.description(keywordRuleInputDescription),
  v.metadata({ ref: "RequestPostKeywordRules" }),
);

export const requestPutKeywordRulesIdSchema = v.pipe(
  v.intersect([keywordRuleInputSchema]),
  v.description(keywordRuleInputDescription),
  v.metadata({ ref: "RequestPutKeywordRulesId" }),
);

export const responseGetKeywordRulesSchema = v.pipe(
  v.array(keywordRuleSchema),
  v.description("キーワード録画ルール一覧の取得のレスポンス。"),
  v.metadata({ ref: "ResponseGetKeywordRules" }),
);

export const responsePostKeywordRulesSchema = v.pipe(
  v.intersect([keywordRuleSchema]),
  v.description(keywordRuleDescription),
  v.metadata({ ref: "ResponsePostKeywordRules" }),
);

export const responsePutKeywordRulesIdSchema = v.pipe(
  v.intersect([keywordRuleSchema]),
  v.description(keywordRuleDescription),
  v.metadata({ ref: "ResponsePutKeywordRulesId" }),
);
