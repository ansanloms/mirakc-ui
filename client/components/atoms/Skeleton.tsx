import styles from "./Skeleton.module.css";

type Props = {
  /** 幅 (CSS の値)。省略すると親の幅いっぱい。 */
  width?: string;

  /** 高さ (CSS の値)。省略すると 1.6rem。 */
  height?: string;

  /** 角丸。sm は --radius-1、card は カードと同じ --radius-3。省略すると sm。 */
  radius?: "sm" | "card";

  /** 配置調整用の追加クラス。 */
  className?: string;
};

/** 読み込み中の中身の位置に置く骨組みの四角。動きは付けない。 */
export default function Skeleton({ width, height, radius = "sm", className }: Props) {
  return (
    <div
      aria-hidden="true"
      className={`${styles.skeleton} ${radius === "card" ? styles.card : ""} ${className ?? ""}`}
      style={{ width, height }}
    />
  );
}
