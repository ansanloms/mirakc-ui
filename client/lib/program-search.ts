import type { components } from "./api/schema.d.ts";
import type { UpcomingProgram } from "./keyword-preview.ts";
import { isSameZonedDay, zonedFromEpochMs } from "./datetime.ts";
import { mergeForProgramTable } from "./recording-schedules.ts";

type Program = components["schemas"]["MirakurunProgram"];
type Schedule = components["schemas"]["WebRecordingSchedule"];

/** 検索の切り替え。「すべて」は URL に出さず、「録画予約」だけを ?filter=reserved で持つ。 */
export type SearchFilter = "all" | "reserved";

/** URL の ?filter= を読む。`reserved` だけを受け、それ以外は undefined (= すべて)。 */
export function parseSearchFilter(value: unknown): "reserved" | undefined {
  return value === "reserved" ? "reserved" : undefined;
}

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
  return upcoming.map(({ program }) => program).filter((program) => matchesName(program, needle));
}

/** 番組名が、小文字にそろえた検索語を含むか。 */
function matchesName(program: Program, needle: string): boolean {
  return (program.name ?? "").toLowerCase().includes(needle);
}

/**
 * 「録画予約」の一覧。全部の状態の予約 (予約の一覧に加え、finished・failed は録画の画面と同じく
 * 履歴と `mergeForProgramTable` で合わせたもの) を、番組の開始が新しい順に並べる。検索語があれば
 * 「すべて」と同じ規則 (番組名・大文字と小文字を区別しない・前後の空白を落とす) で絞る。
 * 空なら全部を返す。
 */
export function searchReserved(
  schedules: Schedule[],
  history: Schedule[] | undefined,
  query: string,
): Schedule[] {
  const needle = query.trim().toLowerCase();
  return mergeForProgramTable(schedules, history)
    .filter((schedule) => needle === "" || matchesName(schedule.program, needle))
    .sort((a, b) => b.program.startAt - a.program.startAt || b.program.id - a.program.id);
}

export type ScheduleDayGroup = {
  /** その日の 0 時 (epoch ms)。 */
  dayEpochMs: number;
  schedules: Schedule[];
};

/** 予約を、番組の開始の日 (ローカルタイムゾーン) ごとにまとめる。日の順と日の中の順は、渡された順。 */
export function groupSchedulesByDay(schedules: Schedule[]): ScheduleDayGroup[] {
  const groups: ScheduleDayGroup[] = [];
  for (const schedule of schedules) {
    const start = zonedFromEpochMs(schedule.program.startAt);
    const last = groups.at(-1);
    if (last !== undefined && isSameZonedDay(zonedFromEpochMs(last.dayEpochMs), start)) {
      last.schedules.push(schedule);
    } else {
      groups.push({ dayEpochMs: start.startOfDay().epochMilliseconds, schedules: [schedule] });
    }
  }
  return groups;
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
