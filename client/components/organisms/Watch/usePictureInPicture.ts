import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

/** Document Picture-in-Picture API (`lib.dom.d.ts` に型が無いため、使う分だけ定義する)。 */
export type DocumentPictureInPictureLike = {
  requestWindow(options: { width: number; height: number }): Promise<Window>;
};

/** ブラウザの `documentPictureInPicture`。未対応・非 secure context なら null。 */
export function getDocumentPictureInPicture(): DocumentPictureInPictureLike | null {
  return (
    (globalThis as { documentPictureInPicture?: DocumentPictureInPictureLike })
      .documentPictureInPicture ?? null
  );
}

/** 開いている document のスタイルを、小窓の document へ複製する。 */
function copyStyles(from: Document, to: Document): void {
  to.documentElement.setAttribute("style", from.documentElement.getAttribute("style") ?? "");
  to.documentElement.lang = from.documentElement.lang;

  for (const sheet of Array.from(from.styleSheets)) {
    try {
      const style = to.createElement("style");
      style.textContent = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join("");
      to.head.append(style);
    } catch {
      // cross-origin のスタイルシートは cssRules を読めない。href で読み込み直す。
      if (sheet.href) {
        const link = to.createElement("link");
        link.rel = "stylesheet";
        link.href = sheet.href;
        to.head.append(link);
      }
    }
  }
}

type Options = {
  api: DocumentPictureInPictureLike | null;
  /** 小窓へ移す要素。 */
  hostRef: RefObject<HTMLElement | null>;
  /** 小窓を閉じたときに host を戻す先。 */
  slotRef: RefObject<HTMLElement | null>;
  getSize: () => { width: number; height: number };
};

/**
 * host 要素を Document Picture-in-Picture の小窓へ移す。
 * 移すのは DOM だけで、React の木は変えない (再 mount しない)。
 */
export function usePictureInPicture({ api, hostRef, slotRef, getSize }: Options) {
  const [active, setActive] = useState(false);
  const pipWindowRef = useRef<Window | null>(null);
  // requestWindow の待ち中。連打で requestWindow が重なるのを防ぐ。
  const pendingRef = useRef(false);
  // requestWindow の待ち中に unmount された場合に、開いた窓を閉じるために使う。
  const aliveRef = useRef(true);
  const getSizeRef = useRef(getSize);
  getSizeRef.current = getSize;

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      pipWindowRef.current?.close();
    };
  }, []);

  const enter = useCallback(async () => {
    const host = hostRef.current;
    if (!api || !host || pipWindowRef.current || pendingRef.current) {
      return;
    }
    let pipWindow: Window;
    pendingRef.current = true;
    try {
      pipWindow = await api.requestWindow(getSizeRef.current());
    } catch {
      // user activation の失効・拒否など。状態は変えない。
      return;
    } finally {
      pendingRef.current = false;
    }
    if (!aliveRef.current || pipWindowRef.current) {
      pipWindow.close();
      return;
    }

    copyStyles(document, pipWindow.document);
    pipWindowRef.current = pipWindow;
    pipWindow.addEventListener(
      "pagehide",
      () => {
        pipWindowRef.current = null;
        const slot = slotRef.current;
        if (slot) {
          slot.append(host);
        } else {
          host.remove();
        }
        setActive(false);
      },
      { once: true },
    );
    pipWindow.document.body.append(host);
    setActive(true);
  }, [api, hostRef, slotRef]);

  const exit = useCallback(() => {
    pipWindowRef.current?.close();
  }, []);

  return { supported: api !== null, active, enter, exit };
}
