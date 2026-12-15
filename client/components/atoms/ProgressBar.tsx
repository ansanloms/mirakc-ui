import styles from "./ProgressBar.module.css";

type Props = {
  /** 進み具合 (0..1)。範囲外は 0..1 に丸める。 */
  value: number;
};

/** 番組の進み具合を示す細い棒。装飾なので支援技術には読ませない。 */
export default function ProgressBar({ value }: Props) {
  const progress = Math.max(0, Math.min(1, value));

  return (
    <span className={styles.bar} aria-hidden="true">
      <span className={styles.fill} style={{ width: `${progress * 100}%` }} />
    </span>
  );
}
