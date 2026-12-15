import styles from "./Button.module.css";

export type ButtonOptions = {
  /** 見た目の種類。 */
  variant?: "default" | "primary" | "danger" | "quiet" | "quietDanger";
  /** 大きさ。 */
  size?: "md" | "sm";
  /** 追加のクラス名。 */
  className?: string;
};

/** Button と同じ見た目を、リンクなど button 以外の要素に当てるためのクラス名。 */
export function buttonClassName({
  variant = "default",
  size = "md",
  className,
}: ButtonOptions = {}) {
  return [styles.button, styles[variant], size === "sm" ? styles.sm : "", className]
    .filter(Boolean)
    .join(" ");
}
