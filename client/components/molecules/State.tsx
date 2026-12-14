import type { ReactNode } from "react";
import Icon from "../atoms/Icon.tsx";
import styles from "./State.module.css";

type Props = {
  /** 空 (アイコンなし) かエラー (警告のアイコン付き・role=alert)。 */
  variant?: "empty" | "error";

  /** 題。 */
  title: string;

  /** 題の下の説明。 */
  description?: string;

  /** 説明の下に置く操作 (「再試行」のボタン等)。 */
  action?: ReactNode;

  /** false なら枠と地を付けず、親いっぱいに中央寄せする。 */
  card?: boolean;

  /** 配置調整用の追加クラス。 */
  className?: string;
};

/** 空とエラーの表示。一覧や画面の中身の位置に置く。 */
export default function State({
  variant = "empty",
  title,
  description,
  action,
  card = true,
  className,
}: Props) {
  return (
    <div
      role={variant === "error" ? "alert" : undefined}
      className={`${styles.state} ${card ? styles.card : styles.bare} ${className ?? ""}`}
    >
      {variant === "error" && (
        <span className={styles.icon}>
          <Icon name="triangle-alert" size={20} />
        </span>
      )}
      <h3 className={styles.title}>{title}</h3>
      {description !== undefined && <p className={styles.description}>{description}</p>}
      {action}
    </div>
  );
}
