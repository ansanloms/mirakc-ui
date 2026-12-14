import Skeleton from "../atoms/Skeleton.tsx";
import styles from "./ListSkeleton.module.css";

type Props = {
  /** 骨組みの行数。 */
  rows: number;

  /** 読み込み中を伝える名前 (aria-label)。 */
  label: string;
};

/** List の読み込み中の骨組み。行の高さと罫線は ListRow に合わせる。 */
export default function ListSkeleton({ rows, label }: Props) {
  return (
    <div role="status" aria-label={label} className={styles.list}>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={styles.row}>
          <Skeleton width="55%" height="1.6rem" />
          <Skeleton width="35%" height="1.2rem" />
        </div>
      ))}
    </div>
  );
}
