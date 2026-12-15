import type { ToastState } from "../../hooks/use-toast.ts";
import Icon from "../atoms/Icon.tsx";
import styles from "./Toast.module.css";

/**
 * 形は `ToastState` と同じ。variant が成功なら role=status、失敗なら role=alert。
 * leaving は退場アニメーションの再生で、アンマウントは呼び出し側が行う。
 */
type Props = Omit<ToastState, "leaving"> & { leaving?: boolean };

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
