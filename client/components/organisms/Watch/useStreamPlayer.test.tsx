import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { t } from "../../../locales/i18n.ts";
import { ignoreRejection, useStreamPlayer } from "./useStreamPlayer.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

type Handler = (...args: unknown[]) => void;

function setup() {
  const handlers: Record<string, Handler> = {};
  const player = {
    on: vi.fn((event: string, handler: Handler) => {
      handlers[event] = handler;
    }),
    load: vi.fn(),
    play: vi.fn(),
    pause: vi.fn(),
    unload: vi.fn(),
    destroy: vi.fn(),
    detachMediaElement: vi.fn(),
    attachMediaElement: vi.fn(),
  };
  const createPlayer = vi.fn((..._args: unknown[]) => player);
  const events = {
    ERROR: "error",
    PES_PRIVATE_DATA_ARRIVED: "pes",
    TIMED_ID3_METADATA_ARRIVED: "id3",
  };
  const isSupported = vi.fn(() => true);
  const loadMpegts = async () =>
    ({ default: { isSupported, Events: events, createPlayer } }) as any;

  const controllers: any[] = [];
  const feeders: any[] = [];
  const renderers: any[] = [];
  class Controller {
    attachFeeder = vi.fn();
    attachRenderer = vi.fn();
    attachMedia = vi.fn();
    detachMedia = vi.fn();
    detachFeeder = vi.fn();
    detachRenderer = vi.fn();
    show = vi.fn();
    hide = vi.fn();
    constructor() {
      controllers.push(this);
    }
  }
  class MPEGTSFeeder {
    feedB24 = vi.fn();
    feedID3 = vi.fn();
    constructor() {
      feeders.push(this);
    }
  }
  class CanvasMainThreadRenderer {
    destroy = vi.fn();
    canvas = document.createElement("canvas");
    getPresentationCanvas = vi.fn(() => this.canvas);
    constructor() {
      renderers.push(this);
    }
  }
  const loadAribb24 = async () => ({ Controller, MPEGTSFeeder, CanvasMainThreadRenderer }) as any;

  const video = document.createElement("video");
  const container = document.createElement("div");
  const videoRef = createRef<HTMLVideoElement>() as { current: HTMLVideoElement | null };
  const captionContainerRef = createRef<HTMLDivElement>() as { current: HTMLDivElement | null };
  videoRef.current = video;
  captionContainerRef.current = container;

  return {
    handlers,
    player,
    createPlayer,
    isSupported,
    loadMpegts,
    loadAribb24,
    controllers,
    feeders,
    renderers,
    video,
    options: (extra: Record<string, unknown> = {}) => ({
      streamUrl: "/stream",
      captionVisible: true,
      loadMpegts,
      loadAribb24,
      videoRef,
      captionContainerRef,
      ...extra,
    }),
  };
}

describe("useStreamPlayer", () => {
  it("streamUrl が無ければプレイヤーを作らず、受信中にもしない", () => {
    const s = setup();
    const { result } = renderHook(() => useStreamPlayer(s.options({ streamUrl: undefined })));
    expect(s.createPlayer).not.toHaveBeenCalled();
    expect(result.current.buffering).toBe(false);
  });

  it("初期化で mpegts と aribb24 を組み立てて再生し、unmount で破棄する", async () => {
    const s = setup();
    const { result, unmount } = renderHook(() => useStreamPlayer(s.options()));
    expect(result.current.buffering).toBe(true);
    await waitFor(() => expect(s.player.play).toHaveBeenCalledTimes(1));

    expect(s.createPlayer.mock.calls[0][0]).toMatchObject({ isLive: true, url: "/stream" });
    expect(s.player.attachMediaElement).toHaveBeenCalledWith(s.video);
    expect(s.player.load).toHaveBeenCalled();
    expect(s.controllers[0].attachMedia).toHaveBeenCalled();
    expect(s.controllers[0].hide).not.toHaveBeenCalled();

    unmount();
    expect(s.player.pause).toHaveBeenCalled();
    expect(s.player.unload).toHaveBeenCalled();
    expect(s.player.detachMediaElement).toHaveBeenCalled();
    expect(s.player.destroy).toHaveBeenCalledTimes(1);
    expect(s.controllers[0].detachMedia).toHaveBeenCalled();
    expect(s.controllers[0].detachFeeder).toHaveBeenCalled();
    expect(s.controllers[0].detachRenderer).toHaveBeenCalledWith(s.renderers[0]);
    expect(s.renderers[0].destroy).toHaveBeenCalledTimes(1);
  });

  it("getCaptionCanvas は初期化後に renderer の canvas を返し、初期化前と unmount 後は null", async () => {
    const s = setup();
    const { result, unmount } = renderHook(() => useStreamPlayer(s.options()));
    expect(result.current.getCaptionCanvas()).toBeNull();
    await waitFor(() => expect(s.player.play).toHaveBeenCalledTimes(1));
    expect(result.current.getCaptionCanvas()).toBe(s.renderers[0].canvas);
    unmount();
    expect(result.current.getCaptionCanvas()).toBeNull();
  });

  it("初期化の途中で unmount したら、プレイヤーを作らない", async () => {
    const s = setup();
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const slowMpegts = async () => {
      await gate;
      return s.loadMpegts();
    };
    const { unmount } = renderHook(() => useStreamPlayer(s.options({ loadMpegts: slowMpegts })));
    unmount();
    release();
    // loader の連鎖 (gate → loadMpegts → Promise.all) が進み切るまで待つ。
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(s.createPlayer).not.toHaveBeenCalled();
  });

  it("captionVisible=false なら初期化時に字幕を隠し、変化を追従する", async () => {
    const s = setup();
    const { rerender } = renderHook(
      ({ captionVisible }) => useStreamPlayer(s.options({ captionVisible })),
      { initialProps: { captionVisible: false } },
    );
    await waitFor(() => expect(s.player.play).toHaveBeenCalled());
    expect(s.controllers[0].hide).toHaveBeenCalledTimes(1);

    rerender({ captionVisible: true });
    expect(s.controllers[0].show).toHaveBeenCalledTimes(1);
    rerender({ captionVisible: false });
    expect(s.controllers[0].hide).toHaveBeenCalledTimes(2);
  });

  it("字幕と ID3 のデータを PTS / DTS の秒換算で feeder へ流す", async () => {
    const s = setup();
    renderHook(() => useStreamPlayer(s.options()));
    await waitFor(() => expect(s.player.play).toHaveBeenCalled());

    s.handlers.pes({ data: [1, 2], pts: 2000, dts: 1000 });
    expect(s.feeders[0].feedB24).toHaveBeenCalledTimes(1);
    const [buf, pts, dts] = s.feeders[0].feedB24.mock.calls[0];
    expect(Array.from(new Uint8Array(buf))).toEqual([1, 2]);
    expect([pts, dts]).toEqual([2, 1]);

    s.handlers.id3({ data: [3], nearest_pts: 5000 });
    const [, pts2, dts2] = s.feeders[0].feedID3.mock.calls[0];
    expect([pts2, dts2]).toEqual([5, 5]);
    expect(s.feeders[0].feedB24).toHaveBeenCalledTimes(1);
  });

  it("ERROR で詳細付きのエラーにし、retry で再受信する", async () => {
    const s = setup();
    const { result } = renderHook(() => useStreamPlayer(s.options()));
    await waitFor(() => expect(s.player.play).toHaveBeenCalledTimes(1));

    act(() => s.handlers.error("NetworkError", "Exception"));
    expect(result.current.error).toEqual({
      description: t("watch.error.description"),
      code: t("watch.error.code", { detail: "NetworkError / Exception" }),
      retryable: true,
    });
    expect(result.current.buffering).toBe(false);

    act(() => result.current.retry());
    expect(result.current.error).toBeUndefined();
    expect(result.current.buffering).toBe(true);
    await waitFor(() => expect(s.createPlayer).toHaveBeenCalledTimes(2));
    expect(s.player.destroy).toHaveBeenCalledTimes(1);
  });

  it("MSE 非対応なら再試行不可のエラーにする", async () => {
    const s = setup();
    s.isSupported.mockReturnValue(false);
    const { result } = renderHook(() => useStreamPlayer(s.options()));
    await waitFor(() => expect(result.current.error).toBeDefined());
    expect(result.current.error).toEqual({
      description: t("watch.error.mseNotSupported"),
      retryable: false,
    });
    expect(result.current.buffering).toBe(false);
    expect(s.createPlayer).not.toHaveBeenCalled();
  });

  it("video の playing / waiting で受信中を切り替え、pause では再生へ戻す", async () => {
    const s = setup();
    const { result } = renderHook(() => useStreamPlayer(s.options()));
    await waitFor(() => expect(s.player.play).toHaveBeenCalled());

    act(() => {
      s.video.dispatchEvent(new Event("playing"));
    });
    expect(result.current.buffering).toBe(false);
    act(() => {
      s.video.dispatchEvent(new Event("waiting"));
    });
    expect(result.current.buffering).toBe(true);

    const play = vi.spyOn(s.video, "play").mockResolvedValue(undefined);
    s.video.dispatchEvent(new Event("pause"));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("unmount 後は video のイベントを拾わない", async () => {
    const s = setup();
    const { unmount } = renderHook(() => useStreamPlayer(s.options()));
    await waitFor(() => expect(s.player.play).toHaveBeenCalled());
    unmount();
    const play = vi.spyOn(s.video, "play").mockResolvedValue(undefined);
    s.video.dispatchEvent(new Event("pause"));
    expect(play).not.toHaveBeenCalled();
  });

  it("ローダが reject したら再試行可能なエラーにし、retry で再度ローダを呼ぶ", async () => {
    const s = setup();
    const loadMpegts = vi.fn(async () => {
      throw new Error("chunk load failed");
    });
    const { result } = renderHook(() => useStreamPlayer(s.options({ loadMpegts })));
    await waitFor(() => expect(result.current.error).toBeDefined());
    expect(result.current.error).toEqual({
      description: t("watch.error.description"),
      code: t("watch.error.code", { detail: "chunk load failed" }),
      retryable: true,
    });
    expect(result.current.buffering).toBe(false);
    expect(loadMpegts).toHaveBeenCalledTimes(1);

    act(() => result.current.retry());
    await waitFor(() => expect(loadMpegts).toHaveBeenCalledTimes(2));
  });

  it("初期化の途中で throw したら、その時点で破棄してエラーにし、unmount で増やさない", async () => {
    const s = setup();
    s.player.load.mockImplementation(() => {
      throw new Error("load failed");
    });
    const { result, unmount } = renderHook(() => useStreamPlayer(s.options()));
    await waitFor(() => expect(result.current.error).toBeDefined());
    expect(result.current.error?.retryable).toBe(true);
    expect(result.current.buffering).toBe(false);
    expect(s.player.destroy).toHaveBeenCalledTimes(1);
    expect(s.renderers[0].destroy).toHaveBeenCalledTimes(1);

    unmount();
    expect(s.player.destroy).toHaveBeenCalledTimes(1);
    expect(s.renderers[0].destroy).toHaveBeenCalledTimes(1);
  });

  it("映像を付ける前に throw しても、pause が throw する player の destroy まで届く", async () => {
    const s = setup();
    s.player.pause.mockImplementation(() => {
      throw new Error("no media element");
    });
    s.player.attachMediaElement.mockImplementation(() => {
      throw new Error("attach failed");
    });
    const { result } = renderHook(() => useStreamPlayer(s.options()));
    await waitFor(() => expect(result.current.error).toBeDefined());
    expect(s.player.pause).toHaveBeenCalled();
    expect(s.player.destroy).toHaveBeenCalledTimes(1);
  });

  it("取り消し済みの初期化が失敗しても、console.error を出さない", async () => {
    const s = setup();
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    let fail: (e: Error) => void = () => {};
    const gate = new Promise<never>((_, reject) => {
      fail = reject;
    });
    const loadMpegts = () => gate;
    const { unmount } = renderHook(() => useStreamPlayer(s.options({ loadMpegts })));
    unmount();
    fail(new Error("late"));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(spy).not.toHaveBeenCalled();
  });

  it("初期化が失敗した後は、video の pause / waiting に反応しない", async () => {
    const s = setup();
    s.player.load.mockImplementation(() => {
      throw new Error("load failed");
    });
    const { result } = renderHook(() => useStreamPlayer(s.options()));
    await waitFor(() => expect(result.current.error).toBeDefined());
    const play = vi.spyOn(s.video, "play").mockResolvedValue(undefined);

    act(() => {
      s.video.dispatchEvent(new Event("pause"));
      s.video.dispatchEvent(new Event("waiting"));
    });
    expect(play).not.toHaveBeenCalled();
    expect(result.current.buffering).toBe(false);
  });

  it("読み込み中に captionVisible を切り替えたら、最後の値で初期化する", async () => {
    const s = setup();
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const slowMpegts = async () => {
      await gate;
      return s.loadMpegts();
    };
    const { rerender } = renderHook(
      ({ captionVisible }) =>
        useStreamPlayer(s.options({ loadMpegts: slowMpegts, captionVisible })),
      { initialProps: { captionVisible: true } },
    );
    rerender({ captionVisible: false });
    release();
    await waitFor(() => expect(s.player.play).toHaveBeenCalled());
    expect(s.controllers[0].hide).toHaveBeenCalled();
  });

  it("streamUrl が undefined になったら、前のエラーと受信中を消す", async () => {
    const s = setup();
    const { result, rerender } = renderHook(
      ({ streamUrl }) => useStreamPlayer(s.options({ streamUrl })),
      { initialProps: { streamUrl: "/stream" as string | undefined } },
    );
    await waitFor(() => expect(s.player.play).toHaveBeenCalledTimes(1));
    act(() => s.handlers.error("NetworkError", "Exception"));
    expect(result.current.error).toBeDefined();

    rerender({ streamUrl: undefined });
    expect(result.current.error).toBeUndefined();
    expect(result.current.buffering).toBe(false);
  });
});

describe("ignoreRejection", () => {
  it("reject を握り、Promise でない値は無視する", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    ignoreRejection(Promise.reject(new Error("blocked")));
    ignoreRejection(undefined);
    ignoreRejection(1);
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off("unhandledRejection", unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });
});
