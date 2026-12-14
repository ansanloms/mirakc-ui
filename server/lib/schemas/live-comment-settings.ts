/**
 * 実況連携設定のスキーマ (内部 API の単一ソース)。
 * OpenAPI の component 名は v.metadata({ ref }) に持つ。
 */
import * as v from "valibot";
import { epochMs, uuid } from "./common.ts";

/** 設定で割り当てを持つ取得元 (表示順)。 */
export const LIVE_COMMENT_SOURCE_IDS = ["nicolive", "nx-jikkyo"] as const;

const liveCommentMappingDescription =
  "実況コメントの 1 チャンネル分の割り当て。\n\nmirakc のチャンネル (MirakurunChannel.channel) に対し、取得元ごとの実況チャンネル ID を対応づける。1 つのチャンネルに複数の取得元・ID を割り当てられる。チャンネル配下の全サービスでこの割り当てを使う。";
const liveCommentMappingInputDescription =
  "実況コメント割り当ての登録および更新の入力。\n\nサーバが採番する `id` と `createdAt` を除いた項目で構成する。";

export const enumSourceSchema = v.pipe(
  v.picklist(LIVE_COMMENT_SOURCE_IDS),
  v.description("コメントの取得元。"),
  v.metadata({ ref: "EnumSource" }),
);

export const liveCommentAssignmentSchema = v.pipe(
  v.strictObject({
    source: enumSourceSchema,
    channelId: v.pipe(
      v.string(),
      v.description("取得元のチャンネル ID。nicolive は `ch` 始まり、nx-jikkyo は `jk` 始まり。"),
    ),
  }),
  v.description(
    "実況コメントの取得元への割り当て 1 件。\n\n取得元 (ニコニコ実況/NX-Jikkyo) と、その取得元での実況チャンネル ID を対応づける。",
  ),
  v.metadata({ ref: "LiveCommentAssignment" }),
);

const channel = v.pipe(
  v.string(),
  v.description("対象チャンネルの Mirakurun channel (MirakurunChannel.channel)。"),
);

const liveCommentMappingEntries = {
  id: uuid("割り当ての識別子。"),
  channel,
  assignments: v.pipe(
    v.array(liveCommentAssignmentSchema),
    v.description("取得元ごとの実況チャンネル ID の割り当て。"),
  ),
  enabled: v.pipe(
    v.boolean(),
    v.description("有効か停止か。停止中はコメント解決の対象から外れる。"),
  ),
  createdAt: epochMs("登録日時。epoch ミリ秒。"),
};

export const liveCommentMappingSchema = v.pipe(
  v.strictObject(liveCommentMappingEntries),
  v.description(liveCommentMappingDescription),
  v.metadata({ ref: "LiveCommentMapping" }),
);

/** KV から読み戻す用。ref を持たず、未知キーを許す。 */
export const storedLiveCommentMappingSchema = v.looseObject(liveCommentMappingEntries);

export const liveCommentMappingInputSchema = v.pipe(
  v.strictObject({
    channel,
    assignments: v.optional(
      v.pipe(
        v.array(liveCommentAssignmentSchema),
        v.description(
          "取得元ごとの実況チャンネル ID の割り当て。1 つのチャンネルに複数の取得元・ID を割り当ててよい。空配列または未指定は割り当て無しを表す。",
        ),
      ),
      () => [],
    ),
    enabled: v.optional(
      v.pipe(
        v.boolean(),
        v.description("有効か停止か。停止中はコメント解決の対象から外れる。未指定は有効。"),
      ),
      true,
    ),
  }),
  v.description(liveCommentMappingInputDescription),
  v.metadata({ ref: "LiveCommentMappingInput" }),
);

export const requestPostLiveCommentSettingsSchema = v.pipe(
  v.intersect([liveCommentMappingInputSchema]),
  v.description(liveCommentMappingInputDescription),
  v.metadata({ ref: "RequestPostLiveCommentSettings" }),
);

export const requestPutLiveCommentSettingsIdSchema = v.pipe(
  v.intersect([liveCommentMappingInputSchema]),
  v.description(liveCommentMappingInputDescription),
  v.metadata({ ref: "RequestPutLiveCommentSettingsId" }),
);

export const responseGetLiveCommentSettingsSchema = v.pipe(
  v.array(liveCommentMappingSchema),
  v.description("実況コメント割り当て一覧の取得のレスポンス。"),
  v.metadata({ ref: "ResponseGetLiveCommentSettings" }),
);

export const responsePostLiveCommentSettingsSchema = v.pipe(
  v.intersect([liveCommentMappingSchema]),
  v.description(liveCommentMappingDescription),
  v.metadata({ ref: "ResponsePostLiveCommentSettings" }),
);

export const responsePutLiveCommentSettingsIdSchema = v.pipe(
  v.intersect([liveCommentMappingSchema]),
  v.description(liveCommentMappingDescription),
  v.metadata({ ref: "ResponsePutLiveCommentSettingsId" }),
);
