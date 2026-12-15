/** path の `:id` (mirakc の複合サービス id) の describeRoute 用の文書。 */
export const serviceIdParam = {
  in: "path" as const,
  name: "id",
  required: true,
  description: "mirakc の複合サービス id。",
  schema: { type: "string" as const },
  example: "3273601024",
};

/**
 * path の `:id` を数値にする。安全な整数でなければ null。
 * 生の path パラメータを上流の URL に埋めない (`../` で別のエンドポイントを叩けるため)。
 */
export function parseServiceId(raw: string | undefined): number | null {
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}
