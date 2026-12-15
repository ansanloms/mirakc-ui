import type { ReactNode } from "react";
import { useRef } from "react";
import Button from "../atoms/Button.tsx";
import Dialog from "./Dialog.tsx";
import styles from "./ConfirmDialog.module.css";

type Props = {
  /** 表示状況。 */
  open: boolean;

  /** 確認の題。 */
  title: string;

  /** 1 行の説明。 */
  children?: ReactNode;

  /** 確定ボタンの文言。 */
  confirmLabel: string;

  /** キャンセルボタンの文言。 */
  cancelLabel: string;

  /** 削除などの破壊的な操作。確定ボタンを danger にする。 */
  danger?: boolean;

  /** 確定を押した後の待ち。両方のボタンを無効にし、Esc・幕・閉じるボタンでも閉じない。 */
  pending?: boolean;

  /** 確定する。 */
  onConfirm: () => void;

  /** キャンセルする (Esc・幕・閉じるボタンも含む)。 */
  onCancel: () => void;
};

/** 確認のダイアログ。足は [キャンセル] [確定] の順。 */
export default function ConfirmDialog(props: Props) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  return (
    <Dialog
      open={props.open}
      title={props.title}
      onClose={props.onCancel}
      dismissible={!props.pending}
      initialFocusRef={confirmRef}
      footer={
        <>
          <Button disabled={props.pending} onClick={props.onCancel}>
            {props.cancelLabel}
          </Button>
          <Button
            ref={confirmRef}
            variant={props.danger ? "danger" : "primary"}
            disabled={props.pending}
            onClick={props.onConfirm}
          >
            {props.confirmLabel}
          </Button>
        </>
      }
    >
      {props.children && <p className={styles.description}>{props.children}</p>}
    </Dialog>
  );
}
