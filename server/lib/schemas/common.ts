/**
 * 内部 API のスキーマが共有する部品と、ResponseError 系の共通スキーマ。
 *
 * client も実行時に import する純粋共有モジュールなので、依存は valibot、
 * ../quality.ts、同じディレクトリのモジュールだけにする。transform
 * (`v.trim`・`v.transform`) は入力と出力の型がずれ、JSON Schema にも変換できない
 * ので入れない。`v.check` は JSON Schema に変換されないので、変換する側で
 * `ignoreActions` に `check` を入れる。OpenAPI に出したい制約 (`format` 等) は
 * `v.metadata` で付ける。
 */
import * as v from "valibot";

// v.uuid() は RFC 9562 の variant (8-b) を要する。従来 (JSON Schema の format: uuid) は
// 形だけを見ていたので、既存の値と既存テストの id を落とさないよう形だけを見る。
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** format: uuid の文字列。 */
export const uuid = (description: string) =>
  v.pipe(
    v.string(),
    v.regex(UUID_PATTERN),
    v.metadata({ format: "uuid" }),
    v.description(description),
  );

// 受理範囲は次のとおり。区切りは t / T / 空白、日付は実在日、オフセットは z か
// コロン付き ±hh:mm が必須、うるう秒は UTC の 23:59 のときだけ。
// v.isoTimestamp() は小文字の t / z とうるう秒を拒否し、+0900 / +09 を受理する。
// 受理範囲が違い、保存済みの値が読み戻しで落ちるため使わない。
const DATE_PATTERN = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
const TIME_PATTERN = /^(\d\d):(\d\d):(\d\d)(\.\d+)?(z|([+-])(\d\d):(\d\d))?$/i;
const DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isDate(str: string): boolean {
  const matches = DATE_PATTERN.exec(str);
  if (matches === null) {
    return false;
  }
  const year = Number(matches[1]);
  const month = Number(matches[2]);
  const day = Number(matches[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const maxDay = month === 2 && leap ? 29 : DAYS[month];
  return month >= 1 && month <= 12 && day >= 1 && maxDay !== undefined && day <= maxDay;
}

// オフセット (z またはコロン付き) を必須とする。うるう秒 (second = 60) は UTC で 23:59 のときだけ許す。
function isFullTime(str: string): boolean {
  const matches = TIME_PATTERN.exec(str);
  if (matches === null || matches[5] === undefined) {
    return false;
  }
  const hour = Number(matches[1]);
  const minute = Number(matches[2]);
  const second = Number(matches[3]);
  const offsetHour = Number(matches[7] ?? 0);
  const offsetMinute = Number(matches[8] ?? 0);
  if (hour > 23 || minute > 59 || second > 60 || offsetHour > 23 || offsetMinute > 59) {
    return false;
  }
  if (second < 60) {
    return true;
  }
  const direction = matches[6] === "+" ? 1 : matches[6] === "-" ? -1 : 0;
  const utcMinute =
    (hour * 60 + minute - direction * (offsetHour * 60 + offsetMinute) + 24 * 60) % (24 * 60);
  return utcMinute === 23 * 60 + 59;
}

function isDateTime(str: string): boolean {
  const [datePart, timePart, extra] = str.split(/t|\s/i);
  return (
    datePart !== undefined &&
    timePart !== undefined &&
    extra === undefined &&
    isDate(datePart) &&
    isFullTime(timePart)
  );
}

/** format: date-time の文字列 (RFC 3339)。 */
export const timestamp = (description: string) =>
  v.pipe(
    v.string(),
    v.check(isDateTime),
    v.metadata({ format: "date-time" }),
    v.description(description),
  );

/** format: int64 の整数。epoch ミリ秒の登録日時等に使う。 */
export const epochMs = (description: string) =>
  v.pipe(v.number(), v.integer(), v.metadata({ format: "int64" }), v.description(description));

/** 検証エラーの先頭を `<path を "." で連結>: <message>` に整形する。path が無ければ message だけ。 */
export function issueMessage(issues: readonly v.BaseIssue<unknown>[]): string {
  const first = issues[0];
  if (first === undefined) {
    return "invalid request body";
  }
  const at = first.path?.map((item) => String(item.key)).join(".") ?? "";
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
