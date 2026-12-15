import Button from "../atoms/Button.tsx";
import styles from "./FormDialogFooter.module.css";

type Props = {
  /** 取り消しボタンの文言。 */
  cancelLabel: string;
  /** 保存ボタンの文言。 */
  saveLabel: string;
  /** 保存ボタンを押せない状態 (入力不正・保存処理中)。 */
  saveDisabled?: boolean;
  /** 保存の失敗の文言。渡すとボタンの上に出す。 */
  error?: string;
  /** 取り消す。 */
  onCancel: () => void;
};

/** 入力ダイアログの足。取り消し・保存 (submit) のボタンを並べ、失敗の文言をその上に出す。 */
export default function FormDialogFooter(props: Props) {
  return (
    <div className={styles.footer}>
      {props.error !== undefined && (
        <p className={styles.error} role="alert">
          {props.error}
        </p>
      )}
      <div className={styles.actions}>
        <Button onClick={props.onCancel}>{props.cancelLabel}</Button>
        <Button type="submit" variant="primary" disabled={props.saveDisabled}>
          {props.saveLabel}
        </Button>
      </div>
    </div>
  );
}
