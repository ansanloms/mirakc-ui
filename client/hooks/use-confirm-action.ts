import { useState } from "react";

/**
 * 確認ダイアログの状態。対象 (`target`) は閉じても残す。閉じる動きの間も題を出すため。
 * `action` の結果 (成功・失敗) は呼び出し側が処理して返す。settle したら、どちらでも閉じる。
 * 同期的な throw は握らない (pending のまま外へ出る)。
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

  const ask = (next: T) => {
    setTarget(next);
    setOpen(true);
  };

  const close = () => setOpen(false);

  const confirm = () => {
    if (target === null) {
      return;
    }
    setPending(true);
    action(target).finally(() => {
      setPending(false);
      setOpen(false);
    });
  };

  return { target, open, pending, ask, close, confirm };
}
