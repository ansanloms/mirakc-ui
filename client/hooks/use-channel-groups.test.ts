import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useChannelGroups } from "./use-channel-groups.ts";

describe("useChannelGroups", () => {
  it("未取得 (undefined) なら空の一覧", () => {
    const { result } = renderHook(() => useChannelGroups(undefined, undefined));
    expect(result.current).toEqual([]);
  });

  it("入力が同じなら同じ参照を返す", () => {
    const channels: [] = [];
    const services: [] = [];
    const { result, rerender } = renderHook(() => useChannelGroups(channels, services));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
