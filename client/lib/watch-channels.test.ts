import { describe, expect, it } from "vitest";
import type { components } from "./api/schema.d.ts";
import { airingChannels, findAiring } from "./watch-channels.ts";

type Service = components["schemas"]["MirakurunService"];
type Program = components["schemas"]["MirakurunProgram"];

const service = (overrides: Partial<Service> = {}): Service => ({
  channel: { channel: "27", type: "GR" },
  hasLogoData: false,
  id: 1,
  name: "テスト局",
  networkId: 32736,
  serviceId: 1024,
  type: 1,
  ...overrides,
});

const program = (overrides: Partial<Program> = {}): Program => ({
  id: 1,
  eventId: 1,
  serviceId: 1024,
  networkId: 32736,
  startAt: 1000,
  duration: 1000,
  isFree: true,
  name: "番組",
  ...overrides,
});

describe("findAiring", () => {
  it("放送中の番組を返す", () => {
    expect(findAiring([program()], service(), 1500)?.id).toBe(1);
  });

  it("番組名が無い番組は番組なしとして扱う", () => {
    expect(findAiring([program({ name: undefined })], service(), 1500)).toBeUndefined();
  });

  it("時間外の番組は返さない", () => {
    expect(findAiring([program()], service(), 2000)).toBeUndefined();
  });

  it("開始ちょうどは放送中として扱う", () => {
    expect(findAiring([program()], service(), 1000)?.id).toBe(1);
  });

  it("終了ちょうどは放送中として扱わない", () => {
    expect(findAiring([program()], service(), 2000)).toBeUndefined();
    expect(findAiring([program()], service(), 1999)?.id).toBe(1);
  });

  it("番組名が空文字の番組は番組なしとして扱う", () => {
    expect(findAiring([program({ name: "" })], service(), 1500)).toBeUndefined();
  });
});

describe("airingChannels", () => {
  const main = service({ id: 1, serviceId: 1024 });
  const sub = service({ id: 2, serviceId: 1025 });
  const bs = service({ id: 3, serviceId: 101, channel: { channel: "BS01", type: "BS" } });
  const programs = [program({ id: 10, serviceId: 1024 }), program({ id: 11, serviceId: 101 })];

  it("放送中の番組が無い局を外す", () => {
    const result = airingChannels([main, sub], programs, "GR", 1500);
    expect(result.map((entry) => entry.service.id)).toEqual([1]);
  });

  it("放送波で絞る", () => {
    const result = airingChannels([main, bs], programs, "BS", 1500);
    expect(result.map((entry) => entry.service.id)).toEqual([3]);
  });

  it("番組が 1 つも無ければ空になる", () => {
    expect(airingChannels([main, sub], [], "GR", 1500)).toEqual([]);
  });

  it("番組がまだ無い (undefined) 間は絞り込まず、その放送波の全部の局を番組なしで返す", () => {
    const result = airingChannels([main, sub, bs], undefined, "GR", 1500);
    expect(result.map((entry) => entry.service.id)).toEqual([1, 2]);
    expect(result.every((entry) => entry.program === undefined && entry.progress === 0)).toBe(true);
  });

  it("放送経過割合を付ける", () => {
    expect(airingChannels([main], programs, "GR", 1500)[0].progress).toBe(0.5);
  });

  it("同じ局で今の番組の後に始まる、名前のある番組のうち最初のものを nextProgram に付ける", () => {
    const list = [
      program({ id: 10, startAt: 1000, duration: 1000 }),
      program({ id: 12, startAt: 3000, duration: 1000, name: "後" }),
      program({ id: 11, startAt: 2000, duration: 1000, name: "次" }),
      program({ id: 13, startAt: 2000, duration: 500, name: undefined }),
      program({ id: 14, startAt: 2000, duration: 500, serviceId: 1025, name: "別の局" }),
    ];
    expect(airingChannels([main], list, "GR", 1500)[0].nextProgram?.id).toBe(11);
  });

  it("今の番組が終わる前に始まる番組は nextProgram にしない", () => {
    const list = [program({ id: 10 }), program({ id: 11, startAt: 1500, name: "重なり" })];
    expect(airingChannels([main], list, "GR", 1500)[0].nextProgram).toBeUndefined();
  });

  it("次の番組が無ければ nextProgram は付かない", () => {
    expect(airingChannels([main], programs, "GR", 1500)[0].nextProgram).toBeUndefined();
  });

  it("番組がまだ無い (undefined) 間は nextProgram を付けない", () => {
    expect(airingChannels([main], undefined, "GR", 1500)[0].nextProgram).toBeUndefined();
  });
});
