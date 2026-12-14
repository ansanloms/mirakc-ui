/**
 * キーワード自動録画ルールのスキーマ (内部 API の単一ソース)。
 * OpenAPI の component 名は v.metadata({ ref }) に持つ。
 */
import * as v from "valibot";
import { epochMs, timestamp, uuid } from "./common.ts";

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
    keyword,
    from,
    to,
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
