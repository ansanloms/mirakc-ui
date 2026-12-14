import type { ReactNode } from "react";
import styles from "./ListRow.module.css";

type Props = {
  /** 題の前に置くもの (スイッチ等)。 */
  leading?: ReactNode;

  /** 題。 */
  title: ReactNode;

  /** 題の下の補足。長いときは折り返す。 */
  caption?: ReactNode;

  /**
   * 渡すと、leading・title・caption を 1 つのボタンで包み、押したときに呼ぶ。trailing はボタンの外。
   * 行いっぱいに伸びる。
   */
  onSelect?: () => void;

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
export default function ListRow({ leading, title, caption, onSelect, trailing, className }: Props) {
  // ボタンの中は phrasing content だけが入るので、ボタンで包むときは span にする。
  const Tag = onSelect ? "span" : "div";
  const body = (
    <>
      {isShown(leading) && <Tag className={styles.leading}>{leading}</Tag>}
      <Tag className={styles.main}>
        <Tag className={styles.title}>{title}</Tag>
        {isShown(caption) && <Tag className={styles.caption}>{caption}</Tag>}
      </Tag>
    </>
  );
  return (
    <li className={`${styles.row} ${onSelect ? styles.selectable : ""} ${className ?? ""}`}>
      {onSelect ? (
        <button type="button" className={styles.select} onClick={onSelect}>
          {body}
        </button>
      ) : (
        body
      )}
      {isShown(trailing) && <div className={styles.trailing}>{trailing}</div>}
    </li>
  );
}
