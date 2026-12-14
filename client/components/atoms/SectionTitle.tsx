import type { ReactNode } from "react";
import styles from "./SectionTitle.module.css";

type Props = {
  children: ReactNode;

  /** 見出しの階層。 */
  as?: "h2" | "h3";

  /** 配置調整用の追加クラス。 */
  className?: string;
};

/** 節の見出し。面 (Card・List) の上に置く。 */
export default function SectionTitle({ children, as: Tag = "h2", className }: Props) {
  return <Tag className={`${styles.title} ${className ?? ""}`}>{children}</Tag>;
}
