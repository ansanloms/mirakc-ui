/**
 * server 側の日時整形ユーティリティ。client/lib/datetime.ts と同様に
 * Temporal を使う (Node 26 はフラグ無しで Temporal を提供する)。
 * テストで固定できるよう timeZone を引数で受け取る。
 */

/** 現在時刻の epoch ミリ秒。 */
export function nowEpochMs(): number {
  return Temporal.Now.instant().epochMilliseconds;
}

/** 実行環境の現在のタイムゾーン。プロセスの TZ 環境変数を反映する。 */
export function currentTimeZone(): string {
  return Temporal.Now.timeZoneId();
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function zoned(epochMs: number, timeZone: string): Temporal.ZonedDateTime {
  return Temporal.Instant.fromEpochMilliseconds(epochMs).toZonedDateTimeISO(timeZone);
}

/**
 * 録画ファイル名用の YYYYMMDDhhmmss。client の formatYmdHms
 * (client/lib/datetime.ts) と同じ表現にし、手動予約とファイル名形式を揃える。
 */
export function formatYmdHms(epochMs: number, timeZone: string): string {
  const z = zoned(epochMs, timeZone);
  return `${z.year}${pad2(z.month)}${pad2(z.day)}${pad2(z.hour)}${pad2(z.minute)}${pad2(z.second)}`;
}

/** 通知文面用の人間可読な日時 (YYYY/MM/DD hh:mm)。 */
export function formatDisplayDateTime(epochMs: number, timeZone: string): string {
  const z = zoned(epochMs, timeZone);
  return `${z.year}/${pad2(z.month)}/${pad2(z.day)} ${pad2(z.hour)}:${pad2(z.minute)}`;
}

/** 通知文面用の時刻 (hh:mm)。放送時間の終了側など日付が自明な場面に使う。 */
export function formatDisplayTime(epochMs: number, timeZone: string): string {
  const z = zoned(epochMs, timeZone);
  return `${pad2(z.hour)}:${pad2(z.minute)}`;
}
