import type { ReactNode } from "react";
import styles from "./List.module.css";

type Props = {
  /** ListRow を並べる。 */
  children: ReactNode;

  /** 一覧の名前 (aria-label)。 */
  label?: string;

  /** 配置調整用の追加クラス。 */
  className?: string;
};

/** 罫線で区切った行を 1 枚の面にまとめる一覧。 */
export default function List({ children, label, className }: Props) {
  return (
    <ul aria-label={label} className={`${styles.list} ${className ?? ""}`}>
      {children}
    </ul>
  );
}
