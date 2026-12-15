import { describe, expect, it, vi } from "vitest";
import { refetchFailed, resolvePageStatus } from "./query-status.ts";

const ok = { data: [1], isError: false, isPending: false };
const pending = { data: undefined, isError: false, isPending: true };
const failedNoData = { data: undefined, isError: true, isPending: false };
const failedWithData = { data: [1], isError: true, isPending: false };

describe("resolvePageStatus", () => {
  it("すべて取得済みなら ready", () => {
    expect(resolvePageStatus([ok], [ok])).toBe("ready");
  });

  it("データがあれば、再取得の失敗でも ready", () => {
    expect(resolvePageStatus([failedWithData])).toBe("ready");
  });

  it("自前の取得がデータ無しで失敗したら error", () => {
    expect(resolvePageStatus([failedNoData], [ok])).toBe("error");
  });

  it("自前の取得が取得中なら loading", () => {
    expect(resolvePageStatus([pending])).toBe("loading");
  });

  it("mirakc 由来だけ失敗したら ready", () => {
    expect(resolvePageStatus([ok], [failedNoData])).toBe("ready");
  });

  it("mirakc 由来が取得中なら loading", () => {
    expect(resolvePageStatus([ok], [pending])).toBe("loading");
  });

  it("自前の失敗は mirakc 由来の取得中より優先する", () => {
    expect(resolvePageStatus([failedNoData], [pending])).toBe("error");
  });
});

describe("refetchFailed", () => {
  it("失敗している query だけ refetch する", () => {
    const failed = { isError: true, refetch: vi.fn() };
    const healthy = { isError: false, refetch: vi.fn() };
    refetchFailed([failed, healthy]);
    expect(failed.refetch).toHaveBeenCalledTimes(1);
    expect(healthy.refetch).not.toHaveBeenCalled();
  });
});
