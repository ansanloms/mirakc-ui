import { describe, expect, it } from "vitest";
import { defaultQuality } from "../../server/lib/quality.ts";
import { defaultWatchSearch, parseWatchSearch, watchLinkProps } from "./watch-search.ts";

describe("parseWatchSearch", () => {
  it("空の search は既定値になる", () => {
    expect(parseWatchSearch({})).toEqual({ audioTrack: 0, quality: defaultQuality, caption: true });
    expect(parseWatchSearch({})).toEqual(defaultWatchSearch);
  });

  it("audioTrack は 0 以上の整数に丸め、整数でなければ 0 にする", () => {
    expect(parseWatchSearch({ audioTrack: 2 }).audioTrack).toBe(2);
    expect(parseWatchSearch({ audioTrack: "1" }).audioTrack).toBe(1);
    expect(parseWatchSearch({ audioTrack: -3 }).audioTrack).toBe(0);
    expect(parseWatchSearch({ audioTrack: 1.5 }).audioTrack).toBe(0);
    expect(parseWatchSearch({ audioTrack: "x" }).audioTrack).toBe(0);
  });

  it("caption は false / 'false' のときだけ false", () => {
    expect(parseWatchSearch({ caption: false }).caption).toBe(false);
    expect(parseWatchSearch({ caption: "false" }).caption).toBe(false);
    expect(parseWatchSearch({ caption: true }).caption).toBe(true);
    expect(parseWatchSearch({ caption: "0" }).caption).toBe(true);
  });

  it("不正な quality は既定値に倒す", () => {
    expect(parseWatchSearch({ quality: "bogus" }).quality).toBe(defaultQuality);
  });
});

describe("watchLinkProps", () => {
  it("視聴ページへのリンク props を既定の search 付きで組む", () => {
    expect(watchLinkProps(3)).toEqual({
      to: "/watch/$serviceId",
      params: { serviceId: "3" },
      search: defaultWatchSearch,
      state: { selected: true },
    });
  });
});
