import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { t } from "../../../locales/i18n.ts";

type MpegtsPlayer = {
  pause: () => void;
  unload: () => void;
  detachMediaElement: () => void;
  destroy: () => void;
  on: (event: string, handler: (...args: unknown[]) => void) => void;
  attachMediaElement: (el: HTMLVideoElement) => void;
  load: () => void;
  play: () => void | Promise<void>;
};

type Aribb24Controller = {
  attachMedia: (media: HTMLVideoElement, container: HTMLElement) => void;
  detachMedia: () => void;
  attachFeeder: (feeder: unknown) => void;
  detachFeeder: () => void;
  attachRenderer: (renderer: unknown) => void;
  detachRenderer: (renderer: unknown) => void;
  show: () => void;
  hide: () => void;
};

type Aribb24Renderer = {
  destroy: () => void;
};

/** プレイヤーのエラー表示情報。 */
export type PlayerError = {
  /** 案内文。 */
  description?: string;
  /** エラーコード等の詳細 (モノスペース表示)。 */
  code?: string;
  /** 再試行可能か (再試行ボタンを出すか)。 */
  retryable: boolean;
};

type Options = {
  /** ストリーム URL。 */
  streamUrl: string | undefined;

  /** 字幕表示状態。 */
  captionVisible: boolean;

  /** mpegts.js モジュールのローダー。既定は動的 import。 */
  loadMpegts?: () => Promise<typeof import("mpegts.js")>;

  /** aribb24.js モジュールのローダー。既定は動的 import。 */
  loadAribb24?: () => Promise<typeof import("aribb24.js")>;

  /** 映像を出す `<video>`。 */
  videoRef: RefObject<HTMLVideoElement | null>;

  /** 字幕を重ねるコンテナ。 */
  captionContainerRef: RefObject<HTMLDivElement | null>;
};

/**
 * `play()` 等が返す Promise の reject を握りつぶす。Promise を返さない実装
 * (フェイク等) では何もしない。
 */
export function ignoreRejection(result: unknown): void {
  if (result && typeof (result as Promise<void>).catch === "function") {
    (result as Promise<void>).catch(() => {});
  }
}

/**
 * mpegts.js のプレイヤーと aribb24.js の字幕レンダラを `streamUrl` に合わせて
 * 初期化・破棄する。error / buffering は再生状態に追従し、retry で再受信する。
 */
export function useStreamPlayer(options: Options) {
  const { videoRef, captionContainerRef } = options;
  const playerRef = useRef<MpegtsPlayer | null>(null);
  const aribb24Ref = useRef<{ controller: Aribb24Controller; renderer: Aribb24Renderer } | null>(
    null,
  );
  const [error, setError] = useState<PlayerError | undefined>(undefined);
  // 受信中 (チューニング / バッファリング) 中は true。streamUrl セット時に true、
  // <video> の playing で false、waiting で再度 true。実際の再生状態に追従する。
  const [buffering, setBuffering] = useState(false);
  // 再試行カウンタ。インクリメントで streamUrl の effect を再実行し再受信する。
  const [retryNonce, setRetryNonce] = useState(0);

  // captionVisible prop の変化を aribb24 コントローラーに反映
  useEffect(() => {
    if (!aribb24Ref.current) {
      return;
    }
    if (options.captionVisible) {
      aribb24Ref.current.controller.show();
    } else {
      aribb24Ref.current.controller.hide();
    }
  }, [options.captionVisible]);

  useEffect(() => {
    if (!options.streamUrl || !videoRef.current || !captionContainerRef.current) {
      return;
    }

    setError(undefined);
    setBuffering(true);

    let destroyed = false;

    // 実際の再生状態に追従して受信中オーバーレイを出し入れする。
    // playing = 映像が流れ始めた / waiting = データ待ちで停止した。
    const video = videoRef.current;
    const handlePlaying = () => {
      if (!destroyed) {
        setBuffering(false);
      }
    };
    const handleWaiting = () => {
      if (!destroyed) {
        setBuffering(true);
      }
    };
    // ライブ配信は一時停止の概念が無く、再生/停止 UI も持たない。メディアキー /
    // OS のメディア UI など経路を問わず pause された場合は即座に再生へ戻し、
    // 「止められない」状態を保証する (データ待ちは waiting なので干渉しない)。
    const handlePause = () => {
      if (destroyed) {
        return;
      }
      ignoreRejection(video.play());
    };
    video.addEventListener("playing", handlePlaying);
    video.addEventListener("waiting", handleWaiting);
    video.addEventListener("pause", handlePause);

    const loadMpegts = options.loadMpegts ?? (() => import("mpegts.js"));
    const loadAribb24 = options.loadAribb24 ?? (() => import("aribb24.js"));

    const init = async () => {
      const [mpegtsModule, aribb24Module] = await Promise.all([loadMpegts(), loadAribb24()]);

      if (destroyed) {
        return;
      }

      const mpegts = mpegtsModule.default;

      if (!mpegts.isSupported()) {
        setError({ description: t("watch.error.mseNotSupported"), retryable: false });
        setBuffering(false);
        return;
      }

      // mpegts.js プレーヤー初期化
      const player = mpegts.createPlayer(
        {
          type: "mpegts",
          isLive: true,
          url: options.streamUrl,
        },
        {
          enableStashBuffer: false,
          liveBufferLatencyChasing: true,
          liveBufferLatencyMaxLatency: 5.0,
          liveBufferLatencyMinRemain: 2.0,
        },
      ) as unknown as MpegtsPlayer;

      const mpegtsEvents = (mpegts as unknown as { Events: Record<string, string> }).Events;

      player.on(mpegtsEvents.ERROR, (errorType: unknown, errorDetail: unknown) => {
        if (!destroyed) {
          const detail = [errorType, errorDetail]
            .filter((v): v is string => typeof v === "string" && v.length > 0)
            .join(" / ");
          setError({
            description: t("watch.error.description"),
            code: detail ? t("watch.error.code", { detail }) : undefined,
            retryable: true,
          });
          setBuffering(false);
        }
      });

      // aribb24.js 字幕コントローラー初期化
      const { Controller, MPEGTSFeeder, CanvasMainThreadRenderer } = aribb24Module;
      const controller = new Controller() as unknown as Aribb24Controller;
      const feeder = new MPEGTSFeeder();
      const renderer = new CanvasMainThreadRenderer() as unknown as Aribb24Renderer;

      controller.attachFeeder(feeder);
      controller.attachRenderer(renderer);
      controller.attachMedia(videoRef.current!, captionContainerRef.current!);

      // 字幕表示状態を初期化
      if (!options.captionVisible) {
        controller.hide();
      }

      // mpegts.js の字幕イベントを aribb24.js に流す
      type PesData = {
        data: ArrayLike<number>;
        pts?: number;
        dts?: number;
        nearest_pts?: number;
      };

      const feed = (kind: "feedB24" | "feedID3") => (data: unknown) => {
        const d = data as PesData;
        (
          feeder as unknown as Record<
            typeof kind,
            (buf: ArrayBuffer, pts: number, dts: number) => void
          >
        )[kind](
          new Uint8Array(d.data).buffer,
          (d.pts ?? d.nearest_pts ?? 0) / 1000,
          (d.dts ?? d.nearest_pts ?? 0) / 1000,
        );
      };

      player.on(mpegtsEvents.PES_PRIVATE_DATA_ARRIVED, feed("feedB24"));
      player.on(mpegtsEvents.TIMED_ID3_METADATA_ARRIVED, feed("feedID3"));

      player.attachMediaElement(videoRef.current!);
      player.load();

      // autoplay blocked — user interaction needed
      ignoreRejection(player.play());

      playerRef.current = player;
      aribb24Ref.current = { controller, renderer };
    };

    init();

    return () => {
      destroyed = true;

      video.removeEventListener("playing", handlePlaying);
      video.removeEventListener("waiting", handleWaiting);
      video.removeEventListener("pause", handlePause);

      if (aribb24Ref.current) {
        try {
          aribb24Ref.current.controller.detachMedia();
          aribb24Ref.current.controller.detachFeeder();
          aribb24Ref.current.controller.detachRenderer(aribb24Ref.current.renderer);
          aribb24Ref.current.renderer.destroy();
        } catch {
          // ignore cleanup errors
        }
        aribb24Ref.current = null;
      }

      if (playerRef.current) {
        try {
          playerRef.current.pause();
          playerRef.current.unload();
          playerRef.current.detachMediaElement();
          playerRef.current.destroy();
        } catch {
          // ignore cleanup errors
        }
        playerRef.current = null;
      }
    };
  }, [options.streamUrl, retryNonce]);

  const retry = () => {
    setError(undefined);
    setBuffering(true);
    setRetryNonce((n) => n + 1);
  };

  return { error, buffering, retry };
}
