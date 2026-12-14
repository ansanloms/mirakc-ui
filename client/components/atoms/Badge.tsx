import type { ReactNode } from "react";
import styles from "./Badge.module.css";

type Props = {
  /** 色の種類。 */
  variant?: "default" | "reserved" | "recording" | "ok" | "fail" | "warn";

  /** 大きさ。sm は番組表のセルのように狭い所で使う。 */
  size?: "md" | "sm";

  children: ReactNode;

  /** 配置調整用の追加クラス。 */
  className?: string;
};

/** 状態を示すラベル。 */
export default function Badge({ variant = "default", size = "md", children, className }: Props) {
  return (
    <span
      className={`${styles.badge} ${styles[variant]} ${styles[size]} ${className ?? ""}`}
      data-variant={variant}
    >
      {children}
    </span>
  );
}
