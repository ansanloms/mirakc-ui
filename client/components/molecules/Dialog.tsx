import type { ComponentProps, ReactNode } from "react";
import { useId } from "react";
import IconButton from "../atoms/IconButton.tsx";
import { useModalDialog } from "../../hooks/use-modal-dialog.ts";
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
  const titleId = useId();
  const dismissible = props.dismissible ?? true;
  const dialog = useModalDialog({
    open: props.open,
    onClose: props.onClose,
    dismissible,
  });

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
