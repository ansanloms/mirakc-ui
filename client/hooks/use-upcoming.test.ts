import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import type { components } from "../lib/api/schema.d.ts";
import { useUpcoming } from "./use-upcoming.ts";

type Program = components["schemas"]["MirakurunProgram"];
type Service = components["schemas"]["MirakurunService"];

const now = Temporal.Instant.from("2026-06-10T12:00:00Z").epochMilliseconds;
const HOUR = 60 * 60 * 1000;

const services = [
  {
    id: 3273601024,
    networkId: 32736,
    serviceId: 1024,
    name: "テレビA",
    type: 1,
    hasLogoData: false,
    channel: { type: "GR", channel: "27" },
  },
] as Service[];

const programs = [
  {
    id: 1,
    eventId: 1,
    serviceId: 1024,
    networkId: 32736,
    startAt: now + HOUR,
    duration: HOUR,
    name: "番組",
    isFree: true,
  },
] as Program[];

describe("useUpcoming", () => {
  it("データが無ければ空の一覧を返す", () => {
    const { result } = renderHook(() => useUpcoming(undefined, undefined, 0));
    expect(result.current).toEqual([]);
  });

  it("入力が変わらなければ、空でない同じ参照を返す", () => {
    const { result, rerender } = renderHook(() => useUpcoming(programs, services, now));
    const first = result.current;
    expect(first.length).toBeGreaterThan(0);
    rerender();
    expect(result.current).toBe(first);
  });

  it("入力が変わったら組み直す", () => {
    const { result, rerender } = renderHook(
      ({ epochMs }) => useUpcoming(programs, services, epochMs),
      { initialProps: { epochMs: now } },
    );
    const first = result.current;
    expect(first).toHaveLength(1);
    // 番組が終わった後の時刻にすると、これからの番組ではなくなる。
    rerender({ epochMs: now + 3 * HOUR });
    expect(result.current).not.toBe(first);
    expect(result.current).toEqual([]);
  });
});
