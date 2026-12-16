import { afterEach, describe, expect, it, vi } from "vitest";
import { captureFrame, containRect, REVOKE_DELAY_MS, saveBlob } from "./screenshot.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("containRect", () => {
  it("横長のコンテナでは左右に余白が出る", () => {
    expect(containRect(1000, 400, 1600, 900)).toEqual({
      x: 144.44444444444446,
      y: 0,
      width: 711.1111111111111,
      height: 400,
    });
  });

  it("縦長のコンテナでは上下に余白が出る", () => {
    expect(containRect(800, 800, 1600, 900)).toEqual({ x: 0, y: 175, width: 800, height: 450 });
  });

  it("同じ比率ならコンテナ全面", () => {
    expect(containRect(800, 450, 1600, 900)).toEqual({ x: 0, y: 0, width: 800, height: 450 });
  });

  it("0 サイズなら空の矩形", () => {
    const empty = { x: 0, y: 0, width: 0, height: 0 };
    expect(containRect(0, 450, 1600, 900)).toEqual(empty);
    expect(containRect(800, 450, 0, 900)).toEqual(empty);
  });
});

function fakeCanvas(blob: Blob | null = new Blob(["png"])) {
  const ctx = { drawImage: vi.fn() };
  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ctx),
    toBlob: vi.fn((cb: (b: Blob | null) => void, type?: string) => {
      void type;
      cb(blob);
    }),
  };
  return { ctx, canvas: canvas as unknown as HTMLCanvasElement, raw: canvas };
}

function fakeVideo(w: number, h: number) {
  return { videoWidth: w, videoHeight: h } as HTMLVideoElement;
}

describe("captureFrame", () => {
  it("フレーム未到着 (videoWidth 0) なら null", async () => {
    const f = fakeCanvas();
    const blob = await captureFrame({
      video: fakeVideo(0, 0),
      captionCanvas: null,
      createCanvas: () => f.canvas,
    });
    expect(blob).toBeNull();
    expect(f.ctx.drawImage).not.toHaveBeenCalled();
  });

  it("字幕なしなら映像の実解像度で映像だけを描く", async () => {
    const f = fakeCanvas();
    const video = fakeVideo(1280, 720);
    const blob = await captureFrame({ video, captionCanvas: null, createCanvas: () => f.canvas });
    expect(blob).toBeInstanceOf(Blob);
    expect(f.canvas.width).toBe(1280);
    expect(f.canvas.height).toBe(720);
    expect(f.ctx.drawImage).toHaveBeenCalledTimes(1);
    expect(f.ctx.drawImage).toHaveBeenCalledWith(video, 0, 0);
    expect(f.raw.toBlob.mock.calls[0][1]).toBe("image/png");
  });

  it("字幕 canvas のレターボックスを除いて映像の全面へ重ねる", async () => {
    const f = fakeCanvas();
    const video = fakeVideo(1600, 900);
    const caption = { width: 800, height: 800 } as HTMLCanvasElement;
    await captureFrame({ video, captionCanvas: caption, createCanvas: () => f.canvas });
    expect(f.ctx.drawImage).toHaveBeenCalledTimes(2);
    expect(f.ctx.drawImage).toHaveBeenLastCalledWith(caption, 0, 175, 800, 450, 0, 0, 1600, 900);
  });

  it("字幕 canvas が 0 サイズなら重ねない", async () => {
    const f = fakeCanvas();
    const caption = { width: 0, height: 0 } as HTMLCanvasElement;
    await captureFrame({
      video: fakeVideo(1280, 720),
      captionCanvas: caption,
      createCanvas: () => f.canvas,
    });
    expect(f.ctx.drawImage).toHaveBeenCalledTimes(1);
  });

  it("toBlob が null を返したら null", async () => {
    const f = fakeCanvas(null);
    const blob = await captureFrame({
      video: fakeVideo(1280, 720),
      captionCanvas: null,
      createCanvas: () => f.canvas,
    });
    expect(blob).toBeNull();
  });
});

describe("saveBlob", () => {
  // jsdom の URL に createObjectURL は無いので、退避して afterEach で書き戻す。
  const original = {
    createObjectURL: URL.createObjectURL,
    revokeObjectURL: URL.revokeObjectURL,
  };

  afterEach(() => {
    vi.useRealTimers();
    Object.assign(URL, original);
    if (original.createObjectURL === undefined) {
      Reflect.deleteProperty(URL, "createObjectURL");
      Reflect.deleteProperty(URL, "revokeObjectURL");
    }
  });

  it("download 付きのアンカーを DOM に付けてクリックし、遅延して Blob URL を解放する", () => {
    vi.useFakeTimers();
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: vi.fn(() => "blob:x"), revokeObjectURL: revoke });
    let attached = false;
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe("a.png");
      expect(this.href).toBe("blob:x");
      attached = this.isConnected;
    });
    saveBlob(new Blob(["x"]), "a.png");
    expect(click).toHaveBeenCalledTimes(1);
    expect(attached).toBe(true);
    expect(document.body.querySelector("a[download]")).toBeNull();
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(REVOKE_DELAY_MS);
    expect(revoke).toHaveBeenCalledWith("blob:x");
  });
});
