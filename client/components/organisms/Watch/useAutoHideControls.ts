import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

/** 操作が止まってから controls を隠すまでの時間 (ミリ秒)。 */
const HIDE_DELAY_MS = 2600;

type Options = {
  /** 音声 / 画質のポップメニューの開閉状態。開いている間は隠さない。 */
  menuOpen: boolean;

  /** タイマーが隠すときにメニューも閉じるために呼ぶ。 */
  setMenuOpen: (open: boolean) => void;
};

/**
 * controls の表示状態。マウス移動 / タップで表示し、操作が止まると自動で隠す。
 */
export function useAutoHideControls({ menuOpen, setMenuOpen }: Options) {
  const [controlsVisible, setControlsVisible] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // マウスが controls の上にある間は非表示タイマーを張らない。
  const controlsHoverRef = useRef(false);

  const clearHideTimer = () => {
    if (hideTimerRef.current !== undefined) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = undefined;
    }
  };

  // 非表示タイマーを張り直す。メニューを開いている間と、マウスが controls の
  // 上にある間は張らない。
  const armHideTimer = (menuIsOpen: boolean) => {
    clearHideTimer();
    if (menuIsOpen || controlsHoverRef.current) {
      return;
    }
    hideTimerRef.current = setTimeout(() => {
      hideTimerRef.current = undefined;
      setControlsVisible(false);
      setMenuOpen(false);
    }, HIDE_DELAY_MS);
  };

  // ポインタ操作で controls を表示し、2.6 秒操作が無ければ自動で隠す。
  const revealControls = () => {
    setControlsVisible(true);
    armHideTimer(menuOpen);
  };

  // マウスがプレイヤーの外へ出たら、メニューを閉じてすぐ隠す。
  const handlePlayerPointerLeave = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") {
      return;
    }
    controlsHoverRef.current = false;
    clearHideTimer();
    setControlsVisible(false);
    setMenuOpen(false);
  };

  // マウスが controls の上にある間はタイマーを止め、出たら (プレイヤー内なら) 張り直す。
  const handleControlsPointerEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") {
      return;
    }
    controlsHoverRef.current = true;
    clearHideTimer();
  };

  const handleControlsPointerLeave = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") {
      return;
    }
    controlsHoverRef.current = false;
    armHideTimer(menuOpen);
  };

  // video 領域のタップ (touch) は controls の表示を反転する。
  const handleVideoPointerDown = (e: ReactPointerEvent<HTMLVideoElement>) => {
    if (e.pointerType !== "touch") {
      return;
    }
    setControlsVisible((prev) => !prev);
  };

  // メニューを開いたら非表示タイマーを止め、閉じたら張り直す。
  // 張り直すのは「開いていたメニューを閉じた」ときだけで、タッチで開いた
  // controls (タイマー無し) には新たにタイマーを張らない。
  const prevMenuRef = useRef(menuOpen);
  useEffect(() => {
    const wasOpen = prevMenuRef.current;
    prevMenuRef.current = menuOpen;
    if (menuOpen) {
      clearHideTimer();
    } else if (wasOpen && controlsVisible) {
      // プレイヤーの外へ出て既に隠した場合は張らない。
      armHideTimer(false);
    }
  }, [menuOpen]);

  // アンマウント時に自動非表示タイマーを掃除する。
  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== undefined) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  return {
    controlsVisible,
    revealControls,
    handlePlayerPointerLeave,
    handleControlsPointerEnter,
    handleControlsPointerLeave,
    handleVideoPointerDown,
  };
}
