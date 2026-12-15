import { describe, expect, it } from "vitest";
import { groupByDay, parseSearchText, searchPrograms } from "./program-search.ts";
import { buildUpcoming } from "./keyword-preview.ts";
import { buildSamplePrograms, sampleServices } from "./fixtures.ts";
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
