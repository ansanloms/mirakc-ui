import type { MouseEvent, PointerEvent, RefObject, SyntheticEvent } from "react";
import { useEffect, useLayoutEffect, useRef } from "react";

type Options = {
  /** 表示状況。 */
  open: boolean;

  /** 利用者の操作 (Esc・幕のクリック) で閉じようとしたときに呼ぶ。親が `open` を変えて閉じたときは呼ばない。 */
  onClose: () => void;

  /** false の間は利用者の操作で閉じない。 */
  dismissible?: boolean;

  /** 開いた直後にフォーカスを当てる要素。無ければブラウザの既定 (先頭の操作できる要素) に任せる。 */
  initialFocusRef?: RefObject<HTMLElement | null>;
};

/**
 * native `<dialog>` を `open` に合わせて開閉し、閉じる経路 (Esc の cancel・close イベント・幕の click) を
 * 親の `onClose` へ束ねる。返す `ref` と `handlers` を `<dialog>` に渡す。
 */
export function useModalDialog(options: Options) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dismissible = options.dismissible ?? true;

  // close イベントで「親が閉じた」と「利用者が閉じた」を見分けるための最新値。
  const openRef = useRef(options.open);
  openRef.current = options.open;
  const dismissibleRef = useRef(dismissible);
  dismissibleRef.current = dismissible;
  const initialFocusRef = useRef(options.initialFocusRef);
  initialFocusRef.current = options.initialFocusRef;

  const showModal = () => {
    dialogRef.current?.showModal();
    initialFocusRef.current?.current?.focus();
  };

  // unmount 中の印。開いたまま unmount されるときは自分で close() してフォーカスを戻す。
  // その close イベントは利用者の操作ではないので、ハンドラは何もしない。
  // StrictMode の再実行では cleanup のあとにもう一度 effect が走るので、印を戻す。
  const unmountingRef = useRef(false);
  useLayoutEffect(() => {
    unmountingRef.current = false;
    return () => {
      unmountingRef.current = true;
      const dialog = dialogRef.current;
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  useEffect((): void => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (options.open && !dialog.open) {
      showModal();
    } else if (!options.open && dialog.open) {
      dialog.close();
    }
  }, [options.open]);

  // Esc。ブラウザに閉じさせず、閉じるかどうかは親の `open` に任せる。
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (dismissible) {
      options.onClose();
    }
  };

  // ブラウザが cancel の中止を無視して閉じた場合 (連続した Esc 等) の保険。
  // 親が `open` を false にして閉じたときは何もしない。
  // 閉じられない間は、呼ばずにその場で開き直す。
  // 開いている間に届いた close は、unmount 前後の close 由来の古いイベントなので無視する。
  const onClose = () => {
    if (unmountingRef.current || !openRef.current || dialogRef.current?.open) {
      return;
    }
    if (dismissibleRef.current) {
      options.onClose();
    } else {
      showModal();
    }
  };

  // 押し始めが dialog 自身だったかどうか。入力欄で始めたドラッグが幕の上で終わっても閉じない。
  const pressedOnBackdropRef = useRef(false);
  const onPointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    pressedOnBackdropRef.current = event.target === event.currentTarget;
  };

  // 幕は dialog 自身への click になる。中身は dialog の全面を覆うので、target が dialog なら幕。
  const onClick = (event: MouseEvent<HTMLDialogElement>) => {
    const pressed = pressedOnBackdropRef.current;
    pressedOnBackdropRef.current = false;
    if (dismissible && pressed && event.target === event.currentTarget) {
      options.onClose();
    }
  };

  return {
    ref: dialogRef,
    handlers: { onCancel, onClose, onPointerDown, onClick },
  };
}
