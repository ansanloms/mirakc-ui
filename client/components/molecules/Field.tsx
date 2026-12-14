import { type ReactNode, useId } from "react";
import styles from "./Field.module.css";

type Control = {
  id: string;
  "aria-describedby"?: string;
  invalid: boolean;
};

type Props = {
  /** 欄の名前。<label> で入力と結ぶ。 */
  label: string;
  /** 補足。error があるときは出さない。 */
  hint?: string;
  /** エラー文。あれば補足の代わりに出し、入力を invalid にする。 */
  error?: string;
  /** 入力に渡す属性を受け取って入力を描画する。 */
  children: (control: Control) => ReactNode;
};

/** ラベル・入力・補足を縦に並べ、<label> で結ぶ。 */
export default function Field({ label, hint, error, children }: Props) {
  const id = useId();
  const messageId = `${id}-message`;
  const hasError = Boolean(error);
  const message = hasError ? error : hint;
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {children({
        id,
        "aria-describedby": message ? messageId : undefined,
        invalid: hasError,
      })}
      {message && (
        <p id={messageId} className={`${styles.message} ${hasError ? styles.error : ""}`}>
          {message}
        </p>
      )}
    </div>
  );
}
