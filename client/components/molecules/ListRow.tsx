import type { ReactNode } from "react";
import styles from "./ListRow.module.css";

type Props = {
  /** 題の前に置くもの (スイッチ等)。 */
  leading?: ReactNode;

  /** 題。 */
  title: ReactNode;

  /** 題の下の補足。長いときは折り返す。 */
  caption?: ReactNode;

  /** 行の末尾に置くもの (ボタン・スイッチ等)。収まらないときは次の行に落ちる。 */
  trailing?: ReactNode;

  /** 配置調整用の追加クラス。 */
  className?: string;
};

/** null・undefined・false・true・空文字は領域ごと出さない。数値 (0 を含む) は出す。 */
function isShown(node: ReactNode): boolean {
  return node !== null && node !== undefined && node !== false && node !== true && node !== "";
}

/** List の 1 行。 */
export default function ListRow({ leading, title, caption, trailing, className }: Props) {
  return (
    <li className={`${styles.row} ${className ?? ""}`}>
      {isShown(leading) && <div className={styles.leading}>{leading}</div>}
      <div className={styles.main}>
        <div className={styles.title}>{title}</div>
        {isShown(caption) && <div className={styles.caption}>{caption}</div>}
      </div>
      {isShown(trailing) && <div className={styles.trailing}>{trailing}</div>}
    </li>
  );
}
