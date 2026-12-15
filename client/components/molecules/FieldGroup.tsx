import { type ReactNode, useId } from "react";
import styles from "./FieldGroup.module.css";

type Props = {
  /** 欄の名前。`role="group"` の名前になる。 */
  label: string;
  /** 中身の下に出す補足。 */
  hint?: string;
  /** 欄の中身。 */
  children: ReactNode;
} & (
  | {
      /** 見出しと操作を 1 行の帯に入れる。 */
      bar: true;
      /** 見出しの右に置く操作 (選択の解除ボタン等)。 */
      action?: ReactNode;
    }
  | {
      /** false なら見出しだけを直に置く。 */
      bar?: false;
      action?: never;
    }
);

/** 見出し (+ 操作)・中身・補足を縦に並べる。Field は入力 1 つ用なので、複数の入力を束ねるときに使う。 */
export default function FieldGroup({ label, action, bar = false, hint, children }: Props) {
  const labelId = useId();
  const labelEl = (
    <span id={labelId} className={styles.label}>
      {label}
    </span>
  );
  return (
    <div className={styles.group} role="group" aria-labelledby={labelId}>
      {bar ? (
        <div className={styles.head}>
          {labelEl}
          {action}
        </div>
      ) : (
        labelEl
      )}
      {children}
      {hint !== undefined && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}
