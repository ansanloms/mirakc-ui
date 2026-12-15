import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export type ToastVariant = "success" | "error";

export type ToastState = {
  message: string;
  variant: ToastVariant;

  /** 退場アニメーション中 (molecules/Toast の leaving に渡す)。 */
  leaving: boolean;

  /** メッセージの右に置く操作 (molecules/Toast の action に渡す)。 */
  action?: ToastAction;
};

export type ToastAction = { label: string; onClick: () => void };

/** 既定の表示時間。失敗は読み直す時間が要るので成功より長い。 */
const SUCCESS_DURATION_MS = 3000;
const ERROR_DURATION_MS = 6000;

/**
 * 自動で消えるトースト表示の状態管理。show で表示し、表示時間経過で
 * leaving (退場アニメーション) に遷移、leaveDurationMs 後にアンマウント
 * する。表示時間は durationMs で固定でき、省くと成功 3 秒・失敗 6 秒。
 * 連続して show した場合は上書きしタイマーをリセットする。
 */
export function useToast(
  durationMs?: number,
  leaveDurationMs = 200,
): {
  toast: ToastState | null;
  show: (message: string, variant: ToastVariant, action?: ToastAction) => void;
} {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];
  };

  const show = useCallback(
    (message: string, variant: ToastVariant, action?: ToastAction) => {
      clearTimers();
      const visibleMs =
        durationMs ?? (variant === "error" ? ERROR_DURATION_MS : SUCCESS_DURATION_MS);
      setToast({ message, variant, leaving: false, ...(action && { action }) });
      timersRef.current = [
        setTimeout(() => {
          setToast((current) => (current === null ? null : { ...current, leaving: true }));
        }, visibleMs),
        setTimeout(() => {
          setToast(null);
          timersRef.current = [];
        }, visibleMs + leaveDurationMs),
      ];
    },
    [durationMs, leaveDurationMs],
  );

  // アンマウント時にタイマーを残さない。
  useEffect(() => {
    return clearTimers;
  }, []);

  return { toast, show };
}

/** トーストを出す関数。`useToast` の `show` と同じ型。 */
export type ShowToast = (message: string, variant: ToastVariant, action?: ToastAction) => void;

/** `templates/Settings` が `show` を子 (子ルートのダイアログ) へ渡すための context。 */
export const ToastContext = createContext<ShowToast | null>(null);

const showNothing: ShowToast = () => {};

/** `ToastContext` の `show` を返す。provider の外では何もしない関数を返す。 */
export function useShowToast(): ShowToast {
  return useContext(ToastContext) ?? showNothing;
}
