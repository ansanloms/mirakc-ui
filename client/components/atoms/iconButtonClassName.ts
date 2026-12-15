import styles from "./IconButton.module.css";

export type IconButtonOptions = {
  /** 見た目の種類。plain は枠なし、line は枠つき。 */
  variant?: "plain" | "line";
  /** 削除などの破壊的な操作。hover で赤くする。 */
  danger?: boolean;
  /** 追加のクラス名。 */
  className?: string;
};

/** IconButton と同じ見た目を、リンクなど button 以外の要素に当てるためのクラス名。 */
export function iconButtonClassName({
  variant = "plain",
  danger = false,
  className,
}: IconButtonOptions = {}) {
  return [styles.button, styles[variant], danger ? styles.danger : "", className]
    .filter(Boolean)
    .join(" ");
}
