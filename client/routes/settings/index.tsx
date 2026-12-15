import { createFileRoute } from "@tanstack/react-router";

// 設定の本体は親のレイアウト (routes/settings.tsx) が描く。ここは何も描かない。
export const Route = createFileRoute("/settings/")({
  component: () => null,
});
