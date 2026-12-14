import Icon from "../atoms/Icon.tsx";
import styles from "./Toast.module.css";

type Props = {
  /** 表示するメッセージ。 */
  message: string;

  /** 成功 / 失敗の見た目。失敗は role=alert、成功は role=status。 */
  variant: "success" | "error";

  /** 退場アニメーションを再生する (アンマウントは呼び出し側が行う)。 */
  leaving?: boolean;

  /** メッセージの右に置く操作 (「再試行」等)。 */
  action?: { label: string; onClick: () => void };
};

/**
 * 画面下部のトースト。登場・退場アニメーション付き。表示の自動消去
 * (leaving への遷移とアンマウント) は呼び出し側 (hooks/use-toast.ts) が
 * 管理し、このコンポーネントは表示専用。
 */
export default function Toast(props: Props) {
  return (
    <div
      role={props.variant === "error" ? "alert" : "status"}
      className={`${styles.toast} ${props.action ? "" : styles.plain} ${
        props.leaving ? styles.leaving : ""
      }`}
    >
      <Icon name={props.variant === "error" ? "circle-alert" : "circle-check"} size={16} />
      <span className={styles.message}>{props.message}</span>
      {props.action && (
        <button type="button" className={styles.action} onClick={props.action.onClick}>
          {props.action.label}
        </button>
      )}
    </div>
  );
}
