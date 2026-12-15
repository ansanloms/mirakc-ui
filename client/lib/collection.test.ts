import { describe, expect, it } from "vitest";
import { toggleIn } from "./collection.ts";

describe("toggleIn", () => {
  it("無ければ末尾に足す", () => {
    expect(toggleIn([1, 2], 3)).toEqual([1, 2, 3]);
  });

  it("あれば取り除く", () => {
    expect(toggleIn(["a", "b", "c"], "b")).toEqual(["a", "c"]);
  });

  it("元の配列を変えない", () => {
    const list = [1];
    toggleIn(list, 2);
    toggleIn(list, 1);
    expect(list).toEqual([1]);
  });
});
