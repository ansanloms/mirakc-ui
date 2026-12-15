import * as v from "valibot";

const digitsSchema = v.pipe(v.string(), v.digits());

/** path の `:id` (mirakc の複合サービス id) の describeRoute 用の文書。 */
export const serviceIdParam = {
  in: "path" as const,
  name: "id",
  required: true,
  description:
    "mirakc の複合サービス id。10 進の数字だけで、符号・小数・指数・空白・16 進を含まない。",
  schema: { type: "string" as const },
  example: "3273601024",
};

/**
 * path の `:id` を数値にする。安全な整数でなければ null。
 * 生の path パラメータを上流の URL に埋めない (`../` で別のエンドポイントを叩けるため)。
 */
export function parseServiceId(raw: string | undefined): number | null {
  if (!v.is(digitsSchema, raw)) {
    return null;
  }
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}
