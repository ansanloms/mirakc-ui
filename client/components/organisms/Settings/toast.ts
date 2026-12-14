import type { useToast } from "../../../hooks/use-toast.ts";

/** 節がトーストを出すための関数。`useToast` の `show` と同じ型で、`action` つきも渡せる。 */
export type OnToast = ReturnType<typeof useToast>["show"];
