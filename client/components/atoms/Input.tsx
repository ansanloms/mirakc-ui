import type { ComponentProps } from "react";
import styles from "./Input.module.css";

type Props = ComponentProps<"input"> & {
  /** 入力が不正な状態。枠を赤くし aria-invalid を付ける。 */
  invalid?: boolean;
  /** 識別子・URL 向けに等幅フォントにする。 */
  mono?: boolean;
};

export default function Input({ invalid, mono, className, ...rest }: Props) {
  const classes = [styles.input, invalid ? styles.invalid : "", mono ? styles.mono : "", className]
    .filter(Boolean)
    .join(" ");
  return <input className={classes} aria-invalid={invalid ? "true" : undefined} {...rest} />;
}
