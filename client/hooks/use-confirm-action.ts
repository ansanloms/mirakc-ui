import { useRef, useState } from "react";

/**
 * 確認ダイアログの状態。対象 (`target`) は閉じても残す。閉じる動きの間も題を出すため。
 * `action` の結果 (成功・失敗) は呼び出し側が処理して返す。settle したら、どちらでも閉じる。
 * 実行中の `confirm` は無視する (再描画の前の連続呼び出しも含む)。
 * 同期的な throw は握らず外へ出すが、pending は戻す (ダイアログは開いたまま)。
 */
export function useConfirmAction<T>(action: (target: T) => Promise<unknown>): {
  /** 直近に ask した対象。閉じた後も残る。 */
  target: T | null;
  open: boolean;
  pending: boolean;
  /** 対象を決めて開く。 */
  ask: (target: T) => void;
  /** 閉じる。 */
  close: () => void;
  /** `target` に対して `action` を走らせ、終わったら閉じる。`target` が無ければ何もしない。 */
  confirm: () => void;
} {
  const [target, setTarget] = useState<T | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  const ask = (next: T) => {
    setTarget(next);
    setOpen(true);
  };

  const close = () => setOpen(false);

  const confirm = () => {
    if (target === null || busy.current) {
      return;
    }
    busy.current = true;
    setPending(true);
    try {
      action(target).finally(() => {
        busy.current = false;
        setPending(false);
        setOpen(false);
      });
    } catch (e) {
      busy.current = false;
      setPending(false);
      throw e;
    }
  };

  return { target, open, pending, ask, close, confirm };
}
