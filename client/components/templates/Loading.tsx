import styles from "./Loading.module.css";

type Props = {
  /** 読み込みの説明文 (例: 「番組表を読み込んでいます」)。省略時は非表示。 */
  label?: string;
};

/** 画面の中央に読み込みの表示 (スピナーと説明文) を置く枠。 */
export default function LoadingTemplate({ label }: Props) {
  return (
    <div className={styles.container}>
      <div role="status" className={styles.loader}>
        <span aria-hidden="true" className={styles.spinner} />
        {label ? <p className={styles.text}>{label}</p> : null}
      </div>
    </div>
  );
}
