import { type Ref, useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "../../hooks/use-debounced-value.ts";
import Icon from "../atoms/Icon.tsx";
import styles from "./SearchField.module.css";

/** 検索語の URL への反映を間引く時間 (ms)。 */
export const SEARCH_DEBOUNCE_MS = 250;

type Props = {
  /** 検索語 (URL の ?q=)。初期値と、外からの変更 (戻る・進む等) への追従に使う。 */
  query: string;

  /** 検索語を更新する。間引いた値で呼ぶ。IME の変換中は呼ばず、確定で呼ぶ。 */
  onQueryChange: (query: string) => void;

  /** 入力欄の名前 (aria-label)。placeholder にも使う。 */
  label: string;

  /** 入力欄の ref。ホットキーでフォーカスと全選択をするために渡す。 */
  inputRef?: Ref<HTMLInputElement>;

  /** マウント時に入力欄へフォーカスする。 */
  autoFocus?: boolean;
};

/** ヘッダの検索欄。検索のページにいる間だけ出し、輪郭で選択中を示す。 */
export default function SearchField(props: Props) {
  // 入力中の値は state で持ち、入力 → URL の方向で書き出す。value を router の往復に直結すると、
  // IME の変換中に値が巻き戻って変換が壊れる。URL (?q=) から取り込むのは、マウント時と、自分が
  // 送った値ではない変更 (戻る・進む等) のときだけにする。
  const [draft, setDraft] = useState(props.query);
  const composingRef = useRef(false);
  // 最後に onQueryChange で送った値 (初期値は props.query)。props.query がこれと違えば外からの変更。
  const lastSentRef = useRef(props.query);

  // 打鍵ごとに URL を書き換えず、結果の計算も走らせないため、間引いた値で反映する。
  const debounced = useDebouncedValue(draft, SEARCH_DEBOUNCE_MS);
  const { onQueryChange } = props;

  const send = (query: string) => {
    lastSentRef.current = query;
    onQueryChange(query);
  };

  // 外から props.query が変わったら、入力欄を合わせる。自分が送った値が戻ってきただけなら何もしない。
  // IME の変換中は追従しない (入力中の値を上書きすると変換が壊れる)。変換が終わると
  // compositionend が入力中の値を送る。
  useEffect(() => {
    if (composingRef.current) {
      return;
    }
    if (props.query === lastSentRef.current) {
      return;
    }
    lastSentRef.current = props.query;
    setDraft(props.query);
  }, [props.query]);

  // IME の変換中は反映しない (compositionend で確定の値を反映する)。props.query を契機に含めると、
  // navigate の戻りで再び発火するため、間引いた値の変化だけを契機にする。入力欄 (draft) と違う
  // 古い値は送らない (外から合わせた直後に、間引き前の値が URL を書き戻すのを防ぐ)。
  useEffect(() => {
    if (composingRef.current) {
      return;
    }
    if (debounced !== draft || debounced === props.query) {
      return;
    }
    send(debounced);
  }, [debounced]);

  return (
    <div className={styles.field}>
      <Icon name="search" size={16} />
      <input
        ref={props.inputRef}
        type="search"
        className={styles.input}
        aria-label={props.label}
        placeholder={props.label}
        autoFocus={props.autoFocus}
        autoComplete="off"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onCompositionStart={() => {
          composingRef.current = true;
        }}
        onCompositionEnd={(event) => {
          composingRef.current = false;
          // 変換の確定値は、間引きを待たずに反映する。検索語が変わらないなら送らない
          // (呼び出し側は検索語の変更で番組詳細を閉じる)。
          const value = event.currentTarget.value;
          if (value !== props.query) {
            send(value);
          }
        }}
      />
    </div>
  );
}
