import type { ComponentProps, ReactNode } from "react";
import { useEffect, useId, useRef } from "react";
import IconButton from "../atoms/IconButton.tsx";
import { useModalDialog } from "../../hooks/use-modal-dialog.ts";
import { t } from "../../locales/i18n.ts";
import { CLOSE_MARGIN_MS, CLOSE_MS, defaultSkipMotion } from "./Panel.tsx";
import styles from "./Dialog.module.css";

type Props = {
  /** 表示状況。 */
  open: boolean;

  /**
   * 利用者の操作 (Esc・幕のクリック・閉じるボタン) で閉じようとしたときに呼ぶ。
   * 親が `open` を変えて閉じたときは呼ばない。実際に閉じるのは親が `open` を false にしたとき。
   */
  onClose: () => void;

  /** 頭に出す題。 */
  title: string;

  /** 本体。縦にあふれたら本体だけがスクロールする。 */
  children?: ReactNode;

  /** 足。主操作を右に置く。無ければ足を出さない。 */
  footer?: ReactNode;

  /** 渡すと頭・本体・足を包む要素が `<form>` になる。足の保存ボタンを `type="submit"` にできる。 */
  form?: ComponentProps<"form">;

  /** false の間は利用者の操作で閉じない (Esc・幕・閉じるボタン)。送信中などに使う。 */
  dismissible?: boolean;

  /**
   * 親が `open` を true から false にして、閉じる動きが終わったときに 1 回呼ぶ。
   * 閉じる途中で開き直されたときと、unmount されたときは呼ばない。動かさない環境では閉じた直後に呼ぶ。
   * 閉じた後に部品を外す (route を移る等) のに使う。
   */
  onClosed?: () => void;

  /** 閉じる動きを待たないか。既定は `Panel` と同じ (`prefers-reduced-motion: reduce`、または `matchMedia` が無い環境)。 */
  skipMotion?: () => boolean;
};

/**
 * 入力と確認のダイアログ。native `<dialog>` に頭 (題と閉じるボタン)・本体・足を載せる。
 * フォーカスの移動と復帰は `showModal()` に任せる。モバイルは画面の下に付く。開閉は幕と本体の fade。
 */
export default function Dialog(props: Props) {
  const titleId = useId();
  const dismissible = props.dismissible ?? true;
  const dialog = useModalDialog({
    open: props.open,
    onClose: props.onClose,
    dismissible,
  });

  // 閉じる動きの終わりを待つ effect を、親の再描画で付け直さないよう、最新の値は ref で持つ。
  const onClosedRef = useRef(props.onClosed);
  onClosedRef.current = props.onClosed;
  const skipMotionRef = useRef(props.skipMotion ?? defaultSkipMotion);
  skipMotionRef.current = props.skipMotion ?? defaultSkipMotion;
  // 開いていた後かどうか。最初から閉じている描画や、通知済みの後では閉じ始めとみなさない。
  const wasOpenRef = useRef(props.open);

  useEffect(() => {
    if (props.open) {
      wasOpenRef.current = true;
      return;
    }
    const element = dialog.ref.current;
    if (!wasOpenRef.current || !element) {
      return;
    }
    wasOpenRef.current = false;
    if (skipMotionRef.current()) {
      onClosedRef.current?.();
      return;
    }
    // 終わりのイベントが届かない場合に備え、長さ + 余裕のタイマーでも通知する。早い方の 1 回だけ。
    let done = false;
    const finish = () => {
      if (done) {
        return;
      }
      done = true;
      onClosedRef.current?.();
    };
    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target === element) {
        finish();
      }
    };
    element.addEventListener("transitionend", onTransitionEnd);
    const timer = setTimeout(finish, CLOSE_MS + CLOSE_MARGIN_MS);
    return () => {
      done = true;
      clearTimeout(timer);
      element.removeEventListener("transitionend", onTransitionEnd);
    };
  }, [props.open, dialog.ref]);

  const content = (
    <>
      <header className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {props.title}
        </h2>
        <IconButton
          icon="x"
          label={t("common.close")}
          onClick={props.onClose}
          disabled={!dismissible}
        />
      </header>
      <div className={styles.body}>{props.children}</div>
      {props.footer && <footer className={styles.foot}>{props.footer}</footer>}
    </>
  );

  return (
    <dialog
      ref={dialog.ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      // 閉じる動きの間は描画が残るので、操作を受けないようにする (二重送信の防止)。
      inert={props.open ? undefined : true}
      {...dialog.handlers}
    >
      {props.form ? (
        <form
          {...props.form}
          className={[styles.frame, props.form.className].filter(Boolean).join(" ")}
        >
          {content}
        </form>
      ) : (
        <div className={styles.frame}>{content}</div>
      )}
    </dialog>
  );
}
