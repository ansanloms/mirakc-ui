import type { ComponentProps } from "react";
import styles from "./Select.module.css";

type Props = ComponentProps<"select"> & {
  /** 入力が不正な状態。枠を赤くし aria-invalid を付ける。 */
  invalid?: boolean;
};

export default function Select({ invalid, className, ...rest }: Props) {
  const classes = [styles.select, invalid ? styles.invalid : "", className]
    .filter(Boolean)
    .join(" ");
  return <select className={classes} aria-invalid={invalid ? "true" : undefined} {...rest} />;
}
