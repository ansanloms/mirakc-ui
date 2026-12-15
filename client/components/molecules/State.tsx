import type { ReactNode } from "react";
import { t } from "../../locales/i18n.ts";
import Button from "../atoms/Button.tsx";
import Icon from "../atoms/Icon.tsx";
import styles from "./State.module.css";

type Props = {
  /** 空 (アイコンなし) かエラー (警告のアイコン付き・role=alert)。 */
  variant?: "empty" | "error";

  /** 題。 */
  title: string;

  /** 題の下の説明。 */
  description?: string;

  /** 説明の下に置く操作。 */
  action?: ReactNode;

  /** 渡すと、説明の下に「再試行」のボタンを出す (action があればそちらを優先する)。 */
  onRetry?: () => void;

  /** false なら枠と地を付けず、親いっぱいに中央寄せする。 */
  card?: boolean;
};

/** 空とエラーの表示。一覧や画面の中身の位置に置く。 */
export default function State({
  variant = "empty",
  title,
  description,
  action,
  card = true,
  onRetry,
}: Props) {
  return (
    <div
      role={variant === "error" ? "alert" : undefined}
      className={`${styles.state} ${card ? styles.card : styles.bare}`}
    >
      {variant === "error" && (
        <span className={styles.icon}>
          <Icon name="triangle-alert" size={20} />
        </span>
      )}
      <h3 className={styles.title}>{title}</h3>
      {description !== undefined && <p className={styles.description}>{description}</p>}
      {action ??
        (onRetry && (
          <Button icon="refresh-cw" onClick={onRetry}>
            {t("common.retry")}
          </Button>
        ))}
    </div>
  );
}
