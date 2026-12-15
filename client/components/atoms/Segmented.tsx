type Option<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  /** 切替の名前 (aria-label)。 */
  label: string;

  /** 選択肢。 */
  options: Option<T>[];

  /** 選択中の値。 */
  value: T;

  /** 選び直したときに呼ぶ。 */
  onChange: (value: T) => void;

  /** 親の幅いっぱいに広げ、選択肢を等分する。 */
  block?: boolean;

  /** 配置調整用の追加クラス。 */
  className?: string;
};

import styles from "./Segmented.module.css";

/** 同じ一覧の絞り込みに使う切替。 */
export default function Segmented<T extends string>(props: Props<T>) {
  return (
    <div
      role="group"
      aria-label={props.label}
      className={`${styles.segmented} ${props.block ? styles.block : ""} ${props.className ?? ""}`}
    >
      {props.options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.option}
          aria-pressed={option.value === props.value}
          onClick={() => props.onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
