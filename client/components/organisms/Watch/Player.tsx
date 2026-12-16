import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { createPortal } from "react-dom";
import type { components } from "../../../lib/api/schema.d.ts";
import type { LiveComment } from "../../../lib/live-comment.ts";
import { t } from "../../../locales/i18n.ts";
import Icon from "../../atoms/Icon.tsx";
import Menu from "../../molecules/Menu.tsx";
import CommentFeed from "./CommentFeed.tsx";
import styles from "./Player.module.css";
import { useAutoHideControls } from "./useAutoHideControls.ts";
import {
  getDocumentPictureInPicture,
  usePictureInPicture,
  type DocumentPictureInPictureLike,
} from "./usePictureInPicture.ts";
import { ignoreRejection, useStreamPlayer } from "./useStreamPlayer.ts";
import { captureFrame, saveBlob } from "./screenshot.ts";
import { formatYmdHms, nowEpochMs } from "../../../lib/datetime.ts";
import { qualities, type Quality } from "../../../../server/lib/quality.ts";

/**
 * MirakurunProgram.audios の各エントリ。ARIB の音声トラック情報。
 */
type AudioInfo = {
  componentType: number;
  isMain: boolean;
  langs: string[];
  samplingRate: number;
};

type Props = {
  /** ストリーム URL。 */
  streamUrl: string | undefined;

  /** 音声トラックインデックス（audios 配列内の位置）。 */
  audioTrackIndex: number;

  /** 音声トラックを変更する。 */
  onAudioTrackChange: (index: number) => void;

  /** 利用可能な音声トラック一覧 (現在オンエア中の番組由来)。 */
  audios: AudioInfo[];

  /** 画質。 */
  quality: Quality;

  /** 画質を変更する。 */
  onQualityChange: (quality: Quality) => void;

  /** 字幕表示状態。 */
  captionVisible: boolean;

  /** 字幕表示を切り替える。 */
  onCaptionToggle: () => void;

  /**
   * サービス選択操作のタイムスタンプ (user gesture trigger)。
   * 値が変わるたびに muted を解除する。0 は「未選択」扱いで無視する。
   */
  serviceSelectedAt: number;

  /** 視聴中のサービス (選択済みかの判定に使う)。 */
  service?: components["schemas"]["MirakurunService"];

  /**
   * 実況コメント (映像上のオーバーレイ表示用)。指定すると右端に開閉タブが
   * 出る。undefined ならオーバーレイ自体を出さない。
   */
  comments?: LiveComment[];

  /**
   * mpegts.js モジュールのローダー。既定は esm.sh からの動的 import。
   * テスト時はフェイクに差し替えて、外部ストリームライブラリの読み込みを断つ。
   */
  loadMpegts?: () => Promise<typeof import("mpegts.js")>;

  /**
   * aribb24.js モジュールのローダー。既定は npm からの動的 import。
   * テスト時はフェイクに差し替える。
   */
  loadAribb24?: () => Promise<typeof import("aribb24.js")>;

  /**
   * 全画面にしたあとで画面の向きを横に固定する。既定は Screen Orientation API。
   * 未対応の環境 (iOS Safari 等) では何もしない。テスト時は差し替える。
   */
  lockOrientation?: () => Promise<void>;

  /**
   * Document Picture-in-Picture API。既定はブラウザの `documentPictureInPicture`。
   * null (未対応) なら PiP ボタンを出さない。テスト時は差し替える。
   */
  documentPictureInPicture?: DocumentPictureInPictureLike | null;

  /**
   * スクリーンショットの保存。既定はブラウザのダウンロード。テスト時は差し替える。
   */
  saveScreenshot?: (blob: Blob, filename: string) => void;

  /** 現在時刻 (epoch ms)。スクリーンショットのファイル名に使う。テスト時は差し替える。 */
  now?: () => number;
};

const defaultLockOrientation = async (): Promise<void> => {
  const orientation = typeof screen === "undefined" ? undefined : screen.orientation;
  if (typeof orientation?.lock !== "function") {
    return;
  }
  await orientation.lock("landscape");
};

export default function WatchPlayer(props: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const captionContainerRef = useRef<HTMLDivElement>(null);
  // autoplay 通過のため初期 muted=true。volume / muted は React state を「真」
  // として useEffect で video element に同期する一方向フロー。volumechange
  // listener は持たない (フルスクリーン等で外部要因で v.muted が変わっても
  // 次の render で必ず state 値に上書きされる)。
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // 映像上のコメントオーバーレイの開閉状態。
  const [commentsOpen, setCommentsOpen] = useState(false);
  // 音声 / 画質のポップメニュー。
  const [menuOpen, setMenuOpen] = useState(false);
  const menuAnchorRef = useRef<HTMLButtonElement>(null);

  // .player は portal で host に描き、PiP ではこの host ごと小窓へ移す。
  // React の木は変わらないので、<video> と再生ライブラリの接続は張り直さない。
  const [host] = useState(() => {
    const el = document.createElement("div");
    el.className = styles.host;
    return el;
  });
  const hostRef = useRef(host);
  const slotRef = useRef<HTMLDivElement>(null);
  const showPlaceholder = !props.streamUrl && !props.service;

  const pip = usePictureInPicture({
    api:
      props.documentPictureInPicture === undefined
        ? getDocumentPictureInPicture()
        : props.documentPictureInPicture,
    hostRef,
    slotRef,
    getSize: () => {
      const rect = playerContainerRef.current?.getBoundingClientRect();
      return {
        width: Math.round(rect?.width || 640),
        height: Math.round(rect?.height || 360),
      };
    },
  });

  // host を slot へ置く。PiP 中は小窓にあるので触らない。
  useLayoutEffect(() => {
    const slot = slotRef.current;
    if (slot && !pip.active && host.parentNode !== slot) {
      slot.append(host);
    }
  });

  // Menu は開いている間、その時点の document にリスナを付ける。host が別 document へ
  // 移ると取り残されるので、出入りのたびに閉じる。
  useEffect(() => {
    setMenuOpen(false);
  }, [pip.active]);

  // ストリームが無くなって slot が消えるときは小窓も閉じる。
  const { active: pipActive, exit: exitPip } = pip;
  useEffect(() => {
    if (showPlaceholder && pipActive) {
      exitPip();
    }
  }, [showPlaceholder, pipActive, exitPip]);

  // React state → video element 同期 (一方向)
  useEffect(() => {
    const v = videoRef.current;
    if (!v) {
      return;
    }
    v.muted = muted;
    v.volume = volume;
  }, [muted, volume]);

  // user gesture (サービスリストクリック) で unmute する。
  useEffect(() => {
    if (props.serviceSelectedAt === 0) {
      return;
    }
    setMuted(false);
  }, [props.serviceSelectedAt]);

  // fullscreenchange を listen して state 同期
  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(document.fullscreenElement === playerContainerRef.current);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, []);

  // メディアキー / OS のメディア UI からの一時停止・停止を無効化する。
  // `useStreamPlayer` の pause→再生 復帰だけでも停止は防げるが、ここで経路の元を断つことで
  // メディアキー押下時に一瞬止まってから戻るブリップ自体を消す。
  useEffect(() => {
    if (!("mediaSession" in navigator)) {
      return;
    }
    const ms = navigator.mediaSession;
    const noop = () => {};
    const actions: MediaSessionAction[] = ["pause", "stop"];
    for (const action of actions) {
      try {
        ms.setActionHandler(action, noop);
      } catch {
        // 未対応のアクションは無視する (ブラウザ差異)。
      }
    }
    return () => {
      for (const action of actions) {
        try {
          ms.setActionHandler(action, null);
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const {
    error,
    buffering,
    retry: handleRetry,
    getCaptionCanvas,
  } = useStreamPlayer({
    streamUrl: props.streamUrl,
    captionVisible: props.captionVisible,
    loadMpegts: props.loadMpegts,
    loadAribb24: props.loadAribb24,
    videoRef,
    captionContainerRef,
  });

  const handleToggleMute = () => {
    setMuted((prev) => !prev);
  };

  const handleVolumeInput = (e: ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    setVolume(value);
    setMuted(value === 0);
  };

  const {
    controlsVisible,
    revealControls,
    handlePlayerPointerLeave,
    handleControlsPointerEnter,
    handleControlsPointerLeave,
    handleVideoPointerDown,
  } = useAutoHideControls({ menuOpen, setMenuOpen });

  const handleToggleFullscreen = () => {
    const el = playerContainerRef.current;
    if (!el) {
      return;
    }
    if (document.fullscreenElement) {
      ignoreRejection(document.exitFullscreen());
    } else {
      // lock() は全画面であることが前提条件。全画面を抜ければ向きの固定は自動で解ける。
      const lockOrientation = props.lockOrientation ?? defaultLockOrientation;
      const entering = el.requestFullscreen?.();
      if (entering && typeof entering.then === "function") {
        ignoreRejection(entering.then(() => lockOrientation()));
      }
    }
  };

  const handleScreenshot = async () => {
    try {
      const blob = await captureFrame({
        video: videoRef.current,
        captionCanvas: props.captionVisible ? getCaptionCanvas() : null,
      });
      if (!blob) {
        console.error("[WatchPlayer] screenshot failed: no frame");
        return;
      }
      const save = props.saveScreenshot ?? saveBlob;
      const now = props.now ?? nowEpochMs;
      save(blob, `mirakc-ui-${formatYmdHms(now())}.png`);
    } catch (e) {
      console.error("[WatchPlayer] screenshot failed", e);
    }
  };

  const handleTogglePip = () => {
    if (pip.active) {
      pip.exit();
      return;
    }
    if (document.fullscreenElement) {
      ignoreRejection(document.exitFullscreen());
    }
    void pip.enter();
  };

  // 「チャンネルを選択してください」はストリームも選択中サービスも無いときだけ出す。
  // サービス選択済み (= streamUrl がまだ無いだけ) のときはプレイヤー面を見せる。
  if (showPlaceholder) {
    return (
      <div className={styles.placeholder}>
        <p>{t("watch.selectService")}</p>
      </div>
    );
  }

  const sliderValue = muted ? 0 : volume;

  const audioLabel = (index: number): string => {
    const a = props.audios[index];
    if (!a) {
      return t("watch.audio.main");
    }
    const base = a.isMain ? t("watch.audio.main") : t("watch.audio.sub");
    const lang = a.langs.length > 0 ? ` (${a.langs.join("/")})` : "";
    return `${base}${lang}`;
  };
  const audioOptions = props.audios.length > 0 ? props.audios.map((_, i) => i) : [0];

  const player = (
    <div
      ref={playerContainerRef}
      className={`${styles.player} ${controlsVisible ? styles.controlsVisible : ""} ${
        pip.active ? styles.pip : ""
      }`}
      onPointerMove={revealControls}
      onPointerLeave={handlePlayerPointerLeave}
      tabIndex={0}
    >
      <video
        ref={videoRef}
        className={styles.video}
        autoPlay
        muted
        disablePictureInPicture
        onPointerDown={handleVideoPointerDown}
      />
      <div ref={captionContainerRef} className={styles.captionContainer} />

      {props.comments !== undefined && (
        <>
          <div
            className={`${styles.comments} ${commentsOpen ? styles.commentsOpen : ""}`}
            aria-hidden={!commentsOpen}
          >
            <CommentFeed comments={props.comments} onVideo showSource />
          </div>
          <button
            type="button"
            className={`${styles.commentsToggle} ${commentsOpen ? styles.commentsToggleOpen : ""}`}
            onClick={() => setCommentsOpen((prev) => !prev)}
            aria-label={commentsOpen ? t("watch.live.overlayHide") : t("watch.live.overlayShow")}
            title={t("watch.tab.live")}
          >
            <span className={styles.commentsToggleIcon}>
              <Icon name="chevron-right" size={20} />
            </span>
          </button>
        </>
      )}

      {buffering && !error && (
        <div className={styles.buffering} role="status">
          <div className={styles.bufSpinner} />
          <span>{t("watch.buffering.label")}</span>
        </div>
      )}

      {error && (
        <div className={styles.playerError} role="alert">
          <Icon name="triangle-alert" size={32} />
          <b className={styles.errTitle}>{t("watch.error.title")}</b>
          {error.description && <span className={styles.errText}>{error.description}</span>}
          {error.code && <span className={styles.errCode}>{error.code}</span>}
          {error.retryable && (
            <button type="button" className={styles.errRetry} onClick={handleRetry}>
              <Icon name="refresh-cw" size={16} />
              {t("watch.error.retry")}
            </button>
          )}
        </div>
      )}

      <div
        className={styles.controls}
        onPointerEnter={handleControlsPointerEnter}
        onPointerLeave={handleControlsPointerLeave}
      >
        <div className={styles.ctrlRow}>
          <div className={`${styles.group} ${styles.volumeGroup}`}>
            <button
              type="button"
              className={styles.cbtn}
              onClick={handleToggleMute}
              aria-label={muted ? t("watch.player.unmute") : t("watch.player.mute")}
            >
              <Icon name={sliderValue === 0 ? "volume-x" : "volume-2"} size={22} />
            </button>
            <input
              type="range"
              className={styles.volumeSlider}
              min={0}
              max={1}
              step={0.01}
              value={sliderValue}
              onChange={handleVolumeInput}
              aria-label={t("watch.player.volume")}
            />
          </div>

          <span className={styles.spacer} />

          <div className={styles.group}>
            <button
              type="button"
              className={`${styles.cbtn} ${styles.cc} ${props.captionVisible ? styles.ccOn : ""}`}
              onClick={props.onCaptionToggle}
              aria-label={props.captionVisible ? t("watch.caption.hide") : t("watch.caption.show")}
              aria-pressed={props.captionVisible}
            >
              <Icon name="captions" size={24} />
            </button>

            <div className={styles.menuWrap}>
              <button
                ref={menuAnchorRef}
                type="button"
                className={`${styles.cbtn} ${styles.txt}`}
                onClick={() => setMenuOpen((v) => !v)}
                aria-label={t("watch.settings.label")}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <Icon name="sliders-horizontal" size={22} />
                {props.quality}
              </button>
              <Menu
                open={menuOpen}
                onClose={() => setMenuOpen(false)}
                label={t("watch.settings.label")}
                placement="top"
                align="end"
                tone="video"
                anchorRef={menuAnchorRef}
                groups={[
                  {
                    label: t("watch.quality.label"),
                    // qualities は低い順。メニューは高い順 (canvas と同じ) に並べる。
                    options: [...qualities].reverse().map((q) => ({ value: q, label: q })),
                    value: props.quality,
                    onSelect: (value) => props.onQualityChange(value as Quality),
                  },
                  {
                    label: t("watch.audio.label"),
                    options: audioOptions.map((i) => ({
                      value: String(i),
                      label: audioLabel(i),
                    })),
                    value: String(props.audioTrackIndex),
                    onSelect: (value) => props.onAudioTrackChange(Number(value)),
                  },
                ]}
              />
            </div>

            <button
              type="button"
              className={styles.cbtn}
              onClick={handleScreenshot}
              aria-label={t("watch.player.screenshot")}
            >
              <Icon name="camera" size={22} />
            </button>

            {pip.supported && (
              <button
                type="button"
                className={styles.cbtn}
                onClick={handleTogglePip}
                aria-label={pip.active ? t("watch.player.exitPip") : t("watch.player.pip")}
              >
                <Icon name="picture-in-picture-2" size={22} />
              </button>
            )}

            {!pip.active && (
              <button
                type="button"
                className={styles.cbtn}
                onClick={handleToggleFullscreen}
                aria-label={
                  isFullscreen ? t("watch.player.exitFullscreen") : t("watch.player.fullscreen")
                }
              >
                <Icon name={isFullscreen ? "minimize" : "maximize"} size={22} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={styles.container}>
      <div ref={slotRef} />
      {pip.active && (
        <div className={styles.pipNotice}>
          <p>{t("watch.player.pipActive")}</p>
          <button type="button" className={styles.errRetry} onClick={pip.exit}>
            {t("watch.player.exitPip")}
          </button>
        </div>
      )}
      {createPortal(player, host)}
    </div>
  );
}
