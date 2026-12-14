import { describe, expect, it } from "vitest";
import type { components } from "./api/schema.d.ts";
import { buildChannelGroups, serviceNumber, sortChannelGroups, sortServices } from "./service.ts";

type Service = components["schemas"]["MirakurunService"];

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

describe("serviceNumber", () => {
  it("remoteControlKeyId が 1 以上ならその値を返す", () => {
    expect(serviceNumber(service({ remoteControlKeyId: 4 }))).toBe(4);
  });

  it("remoteControlKeyId が 0 なら serviceId を返す", () => {
    expect(serviceNumber(service({ remoteControlKeyId: 0, serviceId: 101 }))).toBe(101);
  });

  it("remoteControlKeyId が無ければ serviceId を返す", () => {
    expect(serviceNumber(service({ serviceId: 211 }))).toBe(211);
  });
});

describe("sortServices", () => {
  it("serviceNumber の昇順に並べる", () => {
    const sorted = sortServices([
      service({ id: 1, serviceId: 1, remoteControlKeyId: 8 }),
      service({ id: 2, serviceId: 2, remoteControlKeyId: 1 }),
      service({ id: 3, serviceId: 101, remoteControlKeyId: 0 }),
    ]);
    expect(sorted.map((s) => s.id)).toEqual([2, 1, 3]);
  });

  it("serviceNumber が同じなら serviceId、次に networkId の昇順", () => {
    const sorted = sortServices([
      service({ id: 1, networkId: 3, serviceId: 20, remoteControlKeyId: 1 }),
      service({ id: 2, networkId: 2, serviceId: 30, remoteControlKeyId: 1 }),
      service({ id: 3, networkId: 2, serviceId: 20, remoteControlKeyId: 1 }),
    ]);
    expect(sorted.map((s) => s.id)).toEqual([3, 1, 2]);
  });

  it("入力を書き換えず新しい配列を返す", () => {
    const input = [
      service({ id: 1, remoteControlKeyId: 5 }),
      service({ id: 2, remoteControlKeyId: 1 }),
    ];
    const sorted = sortServices(input);
    expect(sorted).not.toBe(input);
    expect(input.map((s) => s.id)).toEqual([1, 2]);
  });
});

describe("sortChannelGroups", () => {
  const group = (id: string, services: Service[]) => ({
    id,
    type: "GR" as const,
    name: id,
    services,
  });

  it("配下サービスの最小の serviceNumber で並べる", () => {
    const sorted = sortChannelGroups([
      group("a", [
        service({ id: 1, remoteControlKeyId: 9 }),
        service({ id: 2, remoteControlKeyId: 7 }),
      ]),
      group("b", [service({ id: 3, remoteControlKeyId: 3 })]),
    ]);
    expect(sorted.map((g) => g.id)).toEqual(["b", "a"]);
  });

  it("サービスを持たないグループは末尾に置く", () => {
    const sorted = sortChannelGroups([
      group("empty", []),
      group("a", [service({ id: 1, remoteControlKeyId: 9 })]),
    ]);
    expect(sorted.map((g) => g.id)).toEqual(["a", "empty"]);
  });

  it("入力を書き換えず新しい配列を返す", () => {
    const input = [
      group("a", [service({ id: 1, remoteControlKeyId: 9 })]),
      group("b", [service({ id: 2, remoteControlKeyId: 1 })]),
    ];
    const sorted = sortChannelGroups(input);
    expect(sorted).not.toBe(input);
    expect(input.map((g) => g.id)).toEqual(["a", "b"]);
  });
});

describe("buildChannelGroups", () => {
  it("選局番号順に並べた結果を返す", () => {
    const services = [
      service({ id: 1, networkId: 1, serviceId: 1, remoteControlKeyId: 8 }),
      service({ id: 2, networkId: 2, serviceId: 2, remoteControlKeyId: 1 }),
    ];
    const groups = buildChannelGroups(
      [
        {
          channel: "a",
          name: "a",
          type: "GR",
          services: [{ id: 1, name: "x", networkId: 1, serviceId: 1 }],
        },
        {
          channel: "b",
          name: "b",
          type: "GR",
          services: [{ id: 2, name: "y", networkId: 2, serviceId: 2 }],
        },
      ],
      services,
    );
    expect(groups.map((g) => g.id)).toEqual(["b", "a"]);
  });
});
