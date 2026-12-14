// 時刻の整形・計算は Temporal で行う（Date / @std/datetime には依存しない）。
//
// 番組時刻などの「瞬間」は mirakc API と同じく epoch ミリ秒（number）で受け取り、
// ローカルタイムゾーンの Temporal.ZonedDateTime に変換して整形する。
// 日付ピッカーのように「日（カレンダー日）」を前後させる入出力は、タイムゾーンを
// 保持したまま日単位で扱える Temporal.ZonedDateTime を使う（PlainDate は TZ を
// 落とすため使わない）。

import { locale } from "../locales/i18n.ts";

// タイムゾーンはプロセス実行中に変わらないため一度だけ解決してキャッシュする
// （番組表の大量セル描画など、整形のたびに timeZoneId() を引くコストを避ける）。
const TIME_ZONE = Temporal.Now.timeZoneId();

/**
 * ロケールに応じた曜日の短縮名。曜日名は Intl/CLDR に委ねる（手書きの配列を持たない）。
 * 対応言語が増えても locale を渡すだけで CLDR が解決するため、言語固有の関数を作らない。
 */
function weekdayShortName(z: Temporal.ZonedDateTime): string {
  return z.toLocaleString(locale, { weekday: "short" });
}

/** epoch ms をローカルタイムゾーンの ZonedDateTime にする。 */
export function zonedFromEpochMs(epochMs: number): Temporal.ZonedDateTime {
  return Temporal.Instant.fromEpochMilliseconds(epochMs).toZonedDateTimeISO(TIME_ZONE);
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

// ---- ZonedDateTime ベースの整形 core ----
function hm(z: Temporal.ZonedDateTime): string {
  return `${z.hour}:${pad2(z.minute)}`;
}
function md(z: Temporal.ZonedDateTime): string {
  return `${z.month}/${z.day}`;
}

// ---- epoch ms 入力（番組時刻など「瞬間」） ----

/** 現在時刻（epoch ms）。`Date.now()` の Temporal 版。 */
export function nowEpochMs(): number {
  return Temporal.Now.instant().epochMilliseconds;
}

/** "H:mm"（時は 0 詰めなし、分は 2 桁）。 */
export function formatHm(epochMs: number): string {
  return hm(zonedFromEpochMs(epochMs));
}

/** "H"（時のみ）。 */
export function formatH(epochMs: number): string {
  return String(zonedFromEpochMs(epochMs).hour);
}

/** "M/d"。 */
export function formatMd(epochMs: number): string {
  return md(zonedFromEpochMs(epochMs));
}

/** "M/d H:mm"。 */
export function formatMdHm(epochMs: number): string {
  const z = zonedFromEpochMs(epochMs);
  return `${md(z)} ${hm(z)}`;
}

/** "yyyyMMddHHmmss"（録画ファイル名などの連結タイムスタンプ）。 */
export function formatYmdHms(epochMs: number): string {
  const z = zonedFromEpochMs(epochMs);
  return `${z.year}${pad2(z.month)}${pad2(z.day)}${pad2(z.hour)}${pad2(z.minute)}${pad2(z.second)}`;
}

/** ロケールに応じた曜日の短縮名。 */
export function formatWeekday(epochMs: number): string {
  return weekdayShortName(zonedFromEpochMs(epochMs));
}

/** ロケールに応じた「月日(曜日)」。ja-JP では "12月14日(月)"。 */
export function formatMonthDayWeekday(epochMs: number): string {
  return zonedFromEpochMs(epochMs).toLocaleString(locale, {
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}

/**
 * 開始から終了までの範囲。nowMs と同じ日 (ローカルタイムゾーン) なら "{todayLabel} H:mm – H:mm"、
 * それ以外は "M/d(曜) H:mm – H:mm"。24 時を超える表記は使わず、終了も実時刻で出す。
 */
export function formatDayTimeRange(
  startMs: number,
  endMs: number,
  nowMs: number,
  todayLabel: string,
): string {
  const start = zonedFromEpochMs(startMs);
  const day = isSameZonedDay(start, zonedFromEpochMs(nowMs))
    ? todayLabel
    : `${md(start)}(${weekdayShortName(start)})`;
  return `${day} ${hm(start)} – ${formatHm(endMs)}`;
}

/** その時刻が属する「時」の先頭（分以下を 0 にした）epoch ms。 */
export function startOfHourEpochMs(epochMs: number): number {
  return zonedFromEpochMs(epochMs).with({
    minute: 0,
    second: 0,
    millisecond: 0,
    microsecond: 0,
    nanosecond: 0,
  }).epochMilliseconds;
}

/** 番組の進み具合 (0..1)。長さが 0 以下・非有限なら 0、範囲の外は 0 と 1 に収める。 */
export function programProgress(
  program: { startAt: number; duration: number },
  now: number,
): number {
  if (!Number.isFinite(program.duration) || program.duration <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, (now - program.startAt) / program.duration));
}

// ---- ZonedDateTime 入力（日付ピッカー: TZ を保持したまま日単位で扱う） ----

/** 現在時刻のローカル ZonedDateTime。 */
export function nowZoned(): Temporal.ZonedDateTime {
  return Temporal.Now.zonedDateTimeISO();
}

/** ZonedDateTime を "M/d" で整形する。 */
export function formatMdZoned(z: Temporal.ZonedDateTime): string {
  return md(z);
}

/** ZonedDateTime のロケールに応じた曜日の短縮名。 */
export function formatWeekdayZoned(z: Temporal.ZonedDateTime): string {
  return weekdayShortName(z);
}

/** 2 つの ZonedDateTime が（各々の TZ における）同一暦日か。 */
export function isSameZonedDay(a: Temporal.ZonedDateTime, b: Temporal.ZonedDateTime): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

// ---- 日付文字列 (YYYY-MM-DD) ⇔ RFC 3339 日時 (タイムゾーン付き) ----
//
// キーワード録画ルールの期間 from / to は API 上はタイムゾーン付きの RFC 3339
// 日時だが、UI では時刻を持たせず日付ピッカーで扱う。送信時に from は当日の
// 00:00:00、to は当日の 23:59:59 をローカルタイムゾーンのオフセット付きで補う。

function localDateTimeString(date: string, hour: number, minute: number, second: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return Temporal.ZonedDateTime.from({
    year,
    month,
    day,
    hour,
    minute,
    second,
    timeZone: TIME_ZONE,
  }).toString({ timeZoneName: "never" });
}

/** 日付 (YYYY-MM-DD) を、その日のローカル開始時刻 00:00:00 の RFC 3339 文字列にする。 */
export function localStartOfDay(date: string): string {
  return localDateTimeString(date, 0, 0, 0);
}

/** 日付 (YYYY-MM-DD) を、その日のローカル終了時刻 23:59:59 の RFC 3339 文字列にする。 */
export function localEndOfDay(date: string): string {
  return localDateTimeString(date, 23, 59, 59);
}

/** RFC 3339 日時から日付部分 (YYYY-MM-DD) を取り出す。空・未指定は空文字。 */
export function dateOf(datetime: string | undefined | null): string {
  return datetime ? datetime.slice(0, 10) : "";
}
