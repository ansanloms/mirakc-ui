/** 実況コメントのスキーマ (内部 API の単一ソース)。 */
import * as v from "valibot";

export const responseGetCommentsServicesIdStreamSchema = v.pipe(
  v.string(),
  v.description("実況コメントの SSE 中継のレスポンス。"),
  v.metadata({ ref: "ResponseGetCommentsServicesIdStream" }),
);
