import { describe, expect, it } from "vitest";
import {
  groupByDay,
  groupSchedulesByDay,
  parseSearchFilter,
  parseSearchText,
  searchPrograms,
  searchReserved,
} from "./program-search.ts";
import { buildUpcoming } from "./keyword-preview.ts";
import {
  buildRecordingHistory,
  buildRecordingSchedules,
  buildSamplePrograms,
  sampleServices,
} from "./fixtures.ts";
import { zonedFromEpochMs } from "./datetime.ts";

const now = Temporal.Instant.from("2026-06-10T12:00:00Z").epochMilliseconds;
const upcoming = buildUpcoming(buildSamplePrograms(now), sampleServices, now);

describe("searchPrograms", () => {
  it("検索語が空か空白だけなら空の配列を返す", () => {
    expect(searchPrograms(upcoming, "")).toEqual([]);
    expect(searchPrograms(upcoming, "  　 ")).toEqual([]);
  });

  it("番組名に検索語を含む番組を、渡された順で返す", () => {
    const names = searchPrograms(upcoming, "ニュース").map((p) => p.name);
    expect(names).toEqual(
      upcoming.map((u) => u.program.name).filter((n) => n?.includes("ニュース")),
    );
    expect(names).toContain("ニュース７");
    expect(names).toContain("BSニュース");
  });

  it("大文字と小文字を区別しない", () => {
    const base = upcoming[0];
    const list = [{ ...base, program: { ...base.program, name: "NHK Special" } }];
    expect(searchPrograms(list, "nhk special")).toHaveLength(1);
    expect(searchPrograms(list, "NHK SPECIAL")).toHaveLength(1);
  });

  it("検索語の前後の空白を落とす", () => {
    expect(searchPrograms(upcoming, "  ニュース７ ").map((p) => p.name)).toEqual(["ニュース７"]);
  });

  it("一致しなければ空の配列を返す", () => {
    expect(searchPrograms(upcoming, "存在しない番組名XYZ")).toEqual([]);
  });
});

describe("groupByDay", () => {
  const day = (iso: string) => Temporal.Instant.from(iso).epochMilliseconds;
  const at = (startAt: number) => ({ ...upcoming[0].program, startAt });

  it("空なら空の配列", () => {
    expect(groupByDay([], now)).toEqual([]);
  });

  it("開始時刻の日ごとにまとめ、順を保つ", () => {
    const a = at(day("2026-06-10T01:00:00Z"));
    const b = at(day("2026-06-10T02:00:00Z"));
    const c = at(day("2026-06-12T01:00:00Z"));
    const groups = groupByDay([a, b, c], day("2026-06-10T00:00:00Z"));
    expect(groups).toHaveLength(2);
    expect(groups[0].programs).toEqual([a, b]);
    expect(groups[1].programs).toEqual([c]);
  });

  it("dayEpochMs はその日の 0 時 (ローカルタイムゾーン)", () => {
    const [group] = groupByDay([at(day("2026-06-10T01:00:00Z"))], day("2026-06-10T00:00:00Z"));
    const z = zonedFromEpochMs(group.dayEpochMs);
    expect([z.hour, z.minute, z.second]).toEqual([0, 0, 0]);
  });

  it("昨日に始まって放送中の番組は、今日の組に入る", () => {
    const tz = Temporal.Now.timeZoneId();
    const start = Temporal.ZonedDateTime.from(`2026-06-09T23:00:00[${tz}]`);
    const nowAt = Temporal.ZonedDateTime.from(`2026-06-10T00:30:00[${tz}]`);
    const airing = at(start.epochMilliseconds);
    const later = at(nowAt.add({ hours: 3 }).epochMilliseconds);
    const groups = groupByDay([airing, later], nowAt.epochMilliseconds);
    expect(groups).toHaveLength(1);
    expect(groups[0].programs).toEqual([airing, later]);
    expect(groups[0].dayEpochMs).toBe(nowAt.startOfDay().epochMilliseconds);
  });
});

describe("parseSearchText", () => {
  it("文字列はそのまま、数値は文字列にして返す", () => {
    expect(parseSearchText("ニュース")).toBe("ニュース");
    expect(parseSearchText(2024)).toBe("2024");
  });

  it("空・未指定・それ以外の型は undefined", () => {
    expect(parseSearchText("")).toBeUndefined();
    expect(parseSearchText(undefined)).toBeUndefined();
    expect(parseSearchText([])).toBeUndefined();
    expect(parseSearchText({})).toBeUndefined();
  });

  it("Router が読んだ真偽値と null は文字列にして返す", () => {
    expect(parseSearchText(true)).toBe("true");
    expect(parseSearchText(false)).toBe("false");
    expect(parseSearchText(null)).toBe("null");
  });
});

describe("parseSearchFilter", () => {
  it("reserved だけを受け、それ以外は undefined にする", () => {
    expect(parseSearchFilter("reserved")).toBe("reserved");
    expect(parseSearchFilter("all")).toBeUndefined();
    expect(parseSearchFilter(1)).toBeUndefined();
    expect(parseSearchFilter(undefined)).toBeUndefined();
  });
});

describe("searchReserved", () => {
  const schedules = buildRecordingSchedules(now);
  const history = buildRecordingHistory(now);

  it("検索語が空なら全部の状態の予約を、開始の新しい順で返す", () => {
    const result = searchReserved(schedules, undefined, "  ");
    expect(result).toHaveLength(schedules.length);
    const starts = result.map((s) => s.program.startAt);
    expect(starts).toEqual([...starts].sort((a, b) => b - a));
    expect(new Set(result.map((s) => s.state))).toEqual(new Set(schedules.map((s) => s.state)));
  });

  it("履歴の finished・failed を、録画の画面と同じく合わせる (同じ番組は履歴を優先)", () => {
    const result = searchReserved(schedules, history, "");
    const ids = result.map((s) => s.program.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(history[2].program.id);
    const failed = result.find((s) => s.program.id === history[0].program.id);
    expect(failed?.failedReason?.type).toBe("start-recording-failed");
  });

  it("同じ番組が今の予約と履歴の failed の両方にあれば、今の予約の 1 行だけを返す", () => {
    const current = schedules.find((s) => s.state === "scheduled");
    expect(current).toBeDefined();
    const past = {
      ...history[0],
      program: current!.program,
      state: "failed" as const,
    };
    const result = searchReserved(schedules, [past], "").filter(
      (s) => s.program.id === current!.program.id,
    );
    expect(result).toHaveLength(1);
    expect(result[0].state).toBe("scheduled");
  });

  it("番組名で絞る。大文字と小文字を区別せず、前後の空白を落とす", () => {
    expect(
      searchReserved(schedules, undefined, "  ニュース７ ").map((s) => s.program.name),
    ).toEqual(["ニュース７"]);
    const upper = [{ ...schedules[0], program: { ...schedules[0].program, name: "NHK Special" } }];
    expect(searchReserved(upper, undefined, "nhk special")).toHaveLength(1);
  });

  it("一致しなければ空の配列を返す", () => {
    expect(searchReserved(schedules, history, "存在しない番組名XYZ")).toEqual([]);
  });
});

describe("groupSchedulesByDay", () => {
  it("番組の開始の日ごとにまとめ、渡された順を保つ", () => {
    const sorted = searchReserved(buildRecordingSchedules(now), undefined, "");
    const groups = groupSchedulesByDay(sorted);
    expect(groups.flatMap((g) => g.schedules)).toEqual(sorted);
    const days = groups.map((g) => g.dayEpochMs);
    expect(days).toEqual([...days].sort((a, b) => b - a));
    for (const group of groups) {
      for (const s of group.schedules) {
        expect(zonedFromEpochMs(s.program.startAt).startOfDay().epochMilliseconds).toBe(
          group.dayEpochMs,
        );
      }
    }
  });

  it("空なら空の配列を返す", () => {
    expect(groupSchedulesByDay([])).toEqual([]);
  });
});
