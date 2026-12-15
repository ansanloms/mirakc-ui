import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useConfirmAction } from "./use-confirm-action.ts";

function deferred() {
  let resolve!: () => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("useConfirmAction", () => {
  it("ask で対象を持って開き、confirm 中は pending、終わったら閉じて対象は残る", async () => {
    const d = deferred();
    const calls: string[] = [];
    const { result } = renderHook(() =>
      useConfirmAction<string>((x) => {
        calls.push(x);
        return d.promise;
      }),
    );
    expect(result.current.open).toBe(false);
    expect(result.current.target).toBeNull();

    act(() => result.current.ask("a"));
    expect(result.current.open).toBe(true);
    expect(result.current.target).toBe("a");

    act(() => result.current.confirm());
    expect(calls).toEqual(["a"]);
    expect(result.current.pending).toBe(true);
    expect(result.current.open).toBe(true);

    await act(async () => {
      d.resolve();
      await d.promise;
    });
    expect(result.current.pending).toBe(false);
    expect(result.current.open).toBe(false);
    expect(result.current.target).toBe("a");
  });

  it("失敗を握ってトーストにする action でも、終わったら閉じる", async () => {
    const d = deferred();
    const { result } = renderHook(() => useConfirmAction<string>(() => d.promise.catch(() => {})));
    act(() => result.current.ask("a"));
    act(() => result.current.confirm());
    await act(async () => {
      d.reject(new Error("x"));
      await d.promise.catch(() => {});
    });
    expect(result.current.pending).toBe(false);
    expect(result.current.open).toBe(false);
  });

  it("close で閉じ、対象は残る", () => {
    const { result } = renderHook(() => useConfirmAction<string>(() => Promise.resolve()));
    act(() => result.current.ask("a"));
    act(() => result.current.close());
    expect(result.current.open).toBe(false);
    expect(result.current.target).toBe("a");
  });

  it("対象が無いときの confirm は何もしない", () => {
    const calls: string[] = [];
    const { result } = renderHook(() =>
      useConfirmAction<string>((x) => {
        calls.push(x);
        return Promise.resolve();
      }),
    );
    act(() => result.current.confirm());
    expect(calls).toEqual([]);
    expect(result.current.pending).toBe(false);
  });

  it("同期的な throw は握らず外へ出る", () => {
    const { result } = renderHook(() =>
      useConfirmAction<string>((): Promise<void> => {
        throw new Error("sync");
      }),
    );
    act(() => result.current.ask("a"));
    expect(() => act(() => result.current.confirm())).toThrow("sync");
  });

  it("再描画の前に confirm を 2 回呼んでも action は 1 回で、完了後はまた呼べる", async () => {
    const d = deferred();
    const calls: string[] = [];
    const { result } = renderHook(() =>
      useConfirmAction<string>((x) => {
        calls.push(x);
        return d.promise;
      }),
    );
    act(() => result.current.ask("a"));
    act(() => {
      result.current.confirm();
      result.current.confirm();
    });
    expect(calls).toEqual(["a"]);

    await act(async () => {
      d.resolve();
      await d.promise;
    });
    expect(result.current.pending).toBe(false);

    act(() => result.current.ask("b"));
    act(() => result.current.confirm());
    expect(calls).toEqual(["a", "b"]);
  });

  it("同期的な throw の後は pending が戻り、開いたまま閉じられ、続けて confirm できる", async () => {
    let fail = true;
    const calls: string[] = [];
    const { result } = renderHook(() =>
      useConfirmAction<string>((x): Promise<void> => {
        if (fail) {
          throw new Error("sync");
        }
        calls.push(x);
        return Promise.resolve();
      }),
    );
    act(() => result.current.ask("a"));
    expect(() => act(() => result.current.confirm())).toThrow("sync");
    act(() => {});
    expect(result.current.pending).toBe(false);
    expect(result.current.open).toBe(true);

    act(() => result.current.close());
    expect(result.current.open).toBe(false);

    fail = false;
    act(() => result.current.ask("a"));
    await act(async () => result.current.confirm());
    expect(calls).toEqual(["a"]);
    expect(result.current.open).toBe(false);
  });
});
