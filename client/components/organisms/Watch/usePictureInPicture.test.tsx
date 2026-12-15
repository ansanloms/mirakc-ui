import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { usePictureInPicture } from "./usePictureInPicture.ts";

// close() で pagehide を発火する、別 document を持つ偽の小窓。
function fakeWindow() {
  const doc = document.implementation.createHTMLDocument("pip");
  const target = new EventTarget();
  const close = vi.fn(() => target.dispatchEvent(new Event("pagehide")));
  const win = {
    document: doc,
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    close,
  } as unknown as Window;
  return { win, doc, close };
}

function setup(requestWindow: () => Promise<Window>) {
  const host = document.createElement("div");
  const slot = document.createElement("div");
  slot.append(host);
  const hook = renderHook(() =>
    usePictureInPicture({
      api: { requestWindow },
      hostRef: { current: host },
      slotRef: { current: slot },
      getSize: () => ({ width: 640, height: 360 }),
    }),
  );
  return { host, slot, ...hook };
}

describe("usePictureInPicture", () => {
  it("api が null なら supported は false", () => {
    const { result } = renderHook(() =>
      usePictureInPicture({
        api: null,
        hostRef: { current: null },
        slotRef: { current: null },
        getSize: () => ({ width: 1, height: 1 }),
      }),
    );
    expect(result.current.supported).toBe(false);
  });

  it("requestWindow が reject されても active は変わらない", async () => {
    const { result, host, slot } = setup(() => Promise.reject(new Error("NotAllowedError")));
    await act(async () => {
      await result.current.enter();
    });
    expect(result.current.active).toBe(false);
    expect(host.parentNode).toBe(slot);
  });

  it("requestWindow の待ち中に enter を重ねても requestWindow は 1 回", async () => {
    const { win } = fakeWindow();
    let resolve!: (w: Window) => void;
    const requestWindow = vi.fn(() => new Promise<Window>((r) => (resolve = r)));
    const { result } = setup(requestWindow);
    let first!: Promise<void>;
    act(() => {
      first = result.current.enter();
      void result.current.enter();
    });
    expect(requestWindow).toHaveBeenCalledTimes(1);
    await act(async () => {
      resolve(win);
      await first;
    });
    expect(result.current.active).toBe(true);
  });

  it("reject の後は enter をやり直せる", async () => {
    const requestWindow = vi.fn(() => Promise.reject(new Error("NotAllowedError")));
    const { result } = setup(requestWindow);
    await act(async () => {
      await result.current.enter();
    });
    await act(async () => {
      await result.current.enter();
    });
    expect(requestWindow).toHaveBeenCalledTimes(2);
  });

  it("小窓へ host を移し、スタイルを複製し、pagehide で元へ戻す", async () => {
    const style = document.createElement("style");
    style.textContent = ".x { color: red; }";
    document.head.append(style);
    const { win, doc } = fakeWindow();
    const { result, host, slot } = setup(() => Promise.resolve(win));

    await act(async () => {
      await result.current.enter();
    });
    expect(result.current.active).toBe(true);
    expect(host.ownerDocument).toBe(doc);
    expect(host.parentNode).toBe(doc.body);
    expect(doc.head.querySelectorAll("style").length).toBeGreaterThan(0);

    act(() => result.current.exit());
    expect(result.current.active).toBe(false);
    expect(host.parentNode).toBe(slot);
    style.remove();
  });

  it("unmount で小窓を閉じる", async () => {
    const { win, close } = fakeWindow();
    const { result, unmount } = setup(() => Promise.resolve(win));
    await act(async () => {
      await result.current.enter();
    });
    unmount();
    expect(close).toHaveBeenCalledTimes(1);
  });
});
