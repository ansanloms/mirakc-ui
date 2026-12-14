import { describe, expect, it } from "vitest";
import type { components } from "./api/schema.d.ts";
import { serviceNumber } from "./service.ts";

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
