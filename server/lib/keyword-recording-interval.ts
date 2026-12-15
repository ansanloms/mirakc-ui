/** キーワード自動録画のフォールバック実行間隔 (分) の既定。 */
export const defaultKeywordRecordingIntervalMinutes = 60;

/**
 * `KEYWORD_RECORDING_INTERVAL_MINUTES` の値を分にする。`Number` で読む
 * (前後の空白は無視、小数はそのまま)。未設定・空・数値でない・1 未満なら既定 (60)。
 */
export function keywordRecordingIntervalMinutesOf(value: string | undefined): number {
  const minutes = Number(value ?? String(defaultKeywordRecordingIntervalMinutes));
  return Number.isFinite(minutes) && minutes >= 1
    ? minutes
    : defaultKeywordRecordingIntervalMinutes;
}
