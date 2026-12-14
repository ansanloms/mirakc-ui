/**
 * 内部 API のスキーマが共有する部品と、ResponseError 系の共通スキーマ。
 *
 * client も実行時に import する純粋共有モジュールなので、依存は valibot、
 * ../quality.ts、同じディレクトリのモジュールだけにする。入力スキーマは検証
 * (`v.trim`・`v.check`・`v.partialCheck`) を持ってよい。JSON Schema には出ない
 * (`minLength` 等は残る) ので、`v.description` に書き足す。型が変わる
 * `v.transform` は入出力の型がずれるので入れない。
 */
import * as v from "valibot";

/** format: uuid の文字列。 */
export const uuid = (description: string) =>
  v.pipe(v.string(), v.uuid(), v.description(description));

/** format: date-time の文字列。 */
export const timestamp = (description: string) =>
  v.pipe(v.string(), v.isoTimestamp(), v.description(description));

/** format: int64 の整数。epoch ミリ秒の登録日時等に使う。 */
export const epochMs = (description: string) =>
  v.pipe(v.number(), v.integer(), v.metadata({ format: "int64" }), v.description(description));

/**
 * 検証エラーの先頭を `<path を "." で連結>: <message>` に整形する。path が無ければ message だけ。
 * valibot の issue と、Standard Schema の issue (validator の hook が渡す形) の両方を受ける。
 */
export function issueMessage(
  issues: readonly {
    message: string;
    path?: readonly (PropertyKey | { key: unknown })[] | undefined;
  }[],
): string {
  const first = issues[0];
  if (first === undefined) {
    return "invalid request body";
  }
  const at =
    first.path?.map((item) => String(typeof item === "object" ? item.key : item)).join(".") ?? "";
  return at === "" ? first.message : `${at}: ${first.message}`;
}

const responseErrorDescription = "エラーレスポンス。";

export const responseErrorSchema = v.pipe(
  v.object({
    error: v.pipe(v.string(), v.description("エラーの内容を表すメッセージ。")),
  }),
  v.description(responseErrorDescription),
  v.metadata({ ref: "ResponseError" }),
);

export const responseErrorPlainSchema = v.pipe(
  v.string(),
  v.description("text/plain で返すエラーレスポンス。"),
  v.metadata({ ref: "ResponseErrorPlain" }),
);
