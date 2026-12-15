import type { components } from "./api/schema.d.ts";
import type { UpcomingProgram } from "./keyword-preview.ts";
import { isSameZonedDay, zonedFromEpochMs } from "./datetime.ts";

type Program = components["schemas"]["MirakurunProgram"];

/**
 * URL の検索語 (?q=・?keyword=) を読む。文字列か数値を受けて文字列にし、空なら undefined。
 * 数字だけの文字列は、URL では引用符つきで書かれ、読むときは数値で届くため、数値も受ける。
 * Router が読んだ値を文字列に戻すので、`1.50` が `1.5` になる等の正規化が起きる。
 * `true`・`false`・`null` も Router が真偽値・null に読むため、文字列にして受ける。
 */
export function parseSearchText(value: unknown): string | undefined {
  const text =
    typeof value === "string"
      ? value
      : typeof value === "number" || typeof value === "boolean" || value === null
        ? String(value)
        : "";
  return text === "" ? undefined : text;
}

/**
 * 番組名に検索語を含む番組を、渡された順のまま返す。大文字と小文字は区別しない。
 * 検索語の前後の空白は落とし、空なら何も返さない。
 */
export function searchPrograms(upcoming: UpcomingProgram[], query: string): Program[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") {
    return [];
  }
  return upcoming
    .map(({ program }) => program)
    .filter((program) => (program.name ?? "").toLowerCase().includes(needle));
}

export type DayGroup = {
  /** その日の 0 時 (epoch ms)。日の見出しの整形と「今日」の判定に使う。 */
  dayEpochMs: number;
  programs: Program[];
};

/**
 * 開始時刻の日 (ローカルタイムゾーン) ごとにまとめる。日の順と日の中の順は、渡された順。
 * 入力は開始時刻の昇順である前提。始まっている番組は `nowMs` の日の組に入れる。
 */
export function groupByDay(programs: Program[], nowMs: number): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const program of programs) {
    const start = zonedFromEpochMs(Math.max(program.startAt, nowMs));
    const last = groups.at(-1);
    if (last !== undefined && isSameZonedDay(zonedFromEpochMs(last.dayEpochMs), start)) {
      last.programs.push(program);
    } else {
      groups.push({ dayEpochMs: start.startOfDay().epochMilliseconds, programs: [program] });
    }
  }
  return groups;
}
