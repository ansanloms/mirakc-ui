import type { ComponentProps } from "react";
import styles from "./Chip.module.css";

type Props = ComponentProps<"button"> & {
  /** 選ばれているか。 */
  selected: boolean;

  /** 先頭に出す点の色。ジャンルの色のように実行時に決まる値を渡す。 */
  dotColor?: string;
};

/** 押して選ぶチップ。 */
export default function Chip({
  selected,
  dotColor,
  type = "button",
  className,
  children,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={`${styles.chip} ${className ?? ""}`}
      aria-pressed={selected}
      {...rest}
    >
      {dotColor && <span className={styles.dot} style={{ backgroundColor: dotColor }} />}
      {typeof children === "string" ? <span className={styles.label}>{children}</span> : children}
    </button>
  );
}
