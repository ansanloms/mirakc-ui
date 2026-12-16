export type Rect = { x: number; y: number; width: number; height: number };

/**
 * `object-fit: contain` で container に収めたときの content の表示矩形。
 * container の左上を原点とする。
 */
export function containRect(
  containerW: number,
  containerH: number,
  contentW: number,
  contentH: number,
): Rect {
  if (containerW <= 0 || containerH <= 0 || contentW <= 0 || contentH <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const scale = Math.min(containerW / contentW, containerH / contentH);
  const width = contentW * scale;
  const height = contentH * scale;
  return { x: (containerW - width) / 2, y: (containerH - height) / 2, width, height };
}

type CaptureOptions = {
  video: HTMLVideoElement | null;
  /** 字幕を重ねるなら、字幕レンダラの canvas。 */
  captionCanvas: HTMLCanvasElement | null;
  /** 描画用 canvas の生成。テスト時は差し替える。 */
  createCanvas?: () => HTMLCanvasElement;
};

/**
 * 映像の現在のフレームに字幕を重ねた PNG を作る。フレームが未到着なら null。
 * 出力は映像の実解像度で、字幕は映像の領域へ拡大して重ねる。
 */
export async function captureFrame(options: CaptureOptions): Promise<Blob | null> {
  const { video, captionCanvas } = options;
  if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  const canvas = (options.createCanvas ?? (() => document.createElement("canvas")))();
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }
  ctx.drawImage(video, 0, 0);

  if (captionCanvas && captionCanvas.width > 0 && captionCanvas.height > 0) {
    // 字幕 canvas はコンテナ全面で、映像は object-fit: contain。レターボックスを除いて重ねる。
    const r = containRect(
      captionCanvas.width,
      captionCanvas.height,
      video.videoWidth,
      video.videoHeight,
    );
    ctx.drawImage(
      captionCanvas,
      r.x,
      r.y,
      r.width,
      r.height,
      0,
      0,
      video.videoWidth,
      video.videoHeight,
    );
  }

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

/** ダウンロード開始前に URL が失効しないよう、解放を遅らせる時間 (ms)。 */
export const REVOKE_DELAY_MS = 1000;

/** Blob をブラウザのダウンロードとして保存する。 */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}
