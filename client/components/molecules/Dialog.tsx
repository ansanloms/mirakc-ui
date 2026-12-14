import type { ComponentProps, MouseEvent, PointerEvent, ReactNode, SyntheticEvent } from "react";
import { useEffect, useId, useRef } from "react";
import IconButton from "../atoms/IconButton.tsx";
import { t } from "../../locales/i18n.ts";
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
};

/**
 * 入力と確認のダイアログ。native `<dialog>` に頭 (題と閉じるボタン)・本体・足を載せる。
 * フォーカスの移動と復帰は `showModal()` に任せる。モバイルは画面の下に付くシートになる。
 */
export default function Dialog(props: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const dismissible = props.dismissible ?? true;

  // close イベントで「親が閉じた」と「利用者が閉じた」を見分けるための最新値。
  const openRef = useRef(props.open);
  openRef.current = props.open;
  const dismissibleRef = useRef(dismissible);
  dismissibleRef.current = dismissible;

  useEffect((): void => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (props.open && !dialog.open) {
      dialog.showModal();
    } else if (!props.open && dialog.open) {
      dialog.close();
    }
  }, [props.open]);

  // Esc。ブラウザに閉じさせず、閉じるかどうかは親の `open` に任せる。
  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (dismissible) {
      props.onClose();
    }
  };

  // ブラウザが cancel の中止を無視して閉じた場合 (連続した Esc 等) の保険。
  // 親が `open` を false にして閉じたときは何もしない。
  // 閉じられない間は、呼ばずにその場で開き直す。
  const handleClose = () => {
    if (!openRef.current) {
      return;
    }
    if (dismissibleRef.current) {
      props.onClose();
    } else {
      dialogRef.current?.showModal();
    }
  };

  // 押し始めが dialog 自身だったかどうか。入力欄で始めたドラッグが幕の上で終わっても閉じない。
  const pressedOnBackdropRef = useRef(false);
  const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    pressedOnBackdropRef.current = event.target === event.currentTarget;
  };

  // 幕は dialog 自身への click になる。中身は dialog の全面を覆うので、target が dialog なら幕。
  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    const pressed = pressedOnBackdropRef.current;
    pressedOnBackdropRef.current = false;
    if (dismissible && pressed && event.target === event.currentTarget) {
      props.onClose();
    }
  };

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
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClose={handleClose}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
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
