import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { useShowToast } from "./use-toast.ts";

/**
 * ダイアログの「保存して閉じる」mutation。成功したら一覧を invalidate (await しない) し、
 * 成功のトーストを出して close を呼ぶ。失敗では閉じず、トーストも出さない
 * (文言は呼び出し側が isError から決める)。
 */
export function useSaveAndClose<TInput>(options: {
  mutationFn: (input: TInput) => Promise<unknown>;
  /** 保存後に invalidate する一覧の key。 */
  invalidateKey: QueryKey;
  successMessage: string;
  close: () => void;
}) {
  const queryClient = useQueryClient();
  const show = useShowToast();

  return useMutation({
    mutationFn: options.mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: options.invalidateKey });
      show(options.successMessage, "success");
      options.close();
    },
  });
}
