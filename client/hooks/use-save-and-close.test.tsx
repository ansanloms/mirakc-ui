import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useSaveAndClose } from "./use-save-and-close.ts";

const show = vi.fn();
vi.mock("./use-toast.ts", () => ({ useShowToast: () => show }));

const calls: string[] = [];
let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  calls.length = 0;
  show.mockReset();
  show.mockImplementation(() => calls.push("toast"));
  queryClient = new QueryClient();
  vi.spyOn(queryClient, "invalidateQueries").mockImplementation(() => {
    calls.push("invalidate");
    return Promise.resolve();
  });
});

describe("useSaveAndClose", () => {
  it("成功したら invalidate、トースト、close の順に呼ぶ", async () => {
    const close = vi.fn(() => calls.push("close"));
    const mutationFn = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(
      () =>
        useSaveAndClose<string>({
          mutationFn,
          invalidateKey: ["x"],
          successMessage: "保存した",
          close,
        }),
      { wrapper },
    );
    act(() => result.current.mutate("in"));
    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(mutationFn.mock.calls[0][0]).toBe("in");
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ["x"] });
    expect(show).toHaveBeenCalledWith("保存した", "success");
    expect(calls).toEqual(["invalidate", "toast", "close"]);
  });

  it("失敗したら close もトーストも invalidate もしない", async () => {
    const close = vi.fn();
    const { result } = renderHook(
      () =>
        useSaveAndClose<string>({
          mutationFn: () => Promise.reject(new Error("ng")),
          invalidateKey: ["x"],
          successMessage: "保存した",
          close,
        }),
      { wrapper },
    );
    act(() => result.current.mutate("in"));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(close).not.toHaveBeenCalled();
    expect(show).not.toHaveBeenCalled();
    expect(queryClient.invalidateQueries).not.toHaveBeenCalled();
  });
});
