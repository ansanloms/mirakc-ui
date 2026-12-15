import type { ReactElement } from "react";
import Toast from "../components/molecules/Toast.tsx";
import { useToast } from "./use-toast.ts";

/**
 * `useToast` に、トーストの描画を足したもの。`toast` は描画済みの要素 (出ていなければ null)
 * で、出したい位置にそのまま置く。
 */
export function useToastView(
  durationMs?: number,
  leaveDurationMs?: number,
): {
  toast: ReactElement | null;
  show: ReturnType<typeof useToast>["show"];
} {
  const { toast, show } = useToast(durationMs, leaveDurationMs);
  return {
    toast: toast === null ? null : <Toast {...toast} />,
    show,
  };
}
