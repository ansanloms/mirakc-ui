/** トランスコードのスキーマ (内部 API の単一ソース)。 */
import * as v from "valibot";
import { qualities } from "../quality.ts";

export const enumQualitySchema = v.pipe(
  v.picklist(qualities),
  v.description("画質プリセット。未知の値は既定にまるめる。"),
  v.metadata({ ref: "EnumQuality" }),
);

export const enumRawSchema = v.pipe(
  v.picklist(["1"]),
  v.description("1 を指定すると再エンコードを抑えた raw モードで配信する。"),
  v.metadata({ ref: "EnumRaw" }),
);

export const audioTrackSchema = v.pipe(
  v.string(),
  v.digits(),
  v.description(
    "音声トラックのインデックス。10 進の数字だけで、符号・小数・指数・空白・16 進を含まない。",
  ),
);

export const responseGetTranscodeServicesIdSchema = v.pipe(
  v.string(),
  v.description("トランスコードストリームの取得のレスポンス。"),
  v.metadata({ ref: "ResponseGetTranscodeServicesId", format: "binary" }),
);
