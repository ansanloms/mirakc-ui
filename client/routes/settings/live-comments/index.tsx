import { createFileRoute, redirect } from "@tanstack/react-router";

// 実況コメントは設定の 1 ページに移った。古い URL (/settings/live-comments) は新しい場所へ寄せる。
// 追加・編集のダイアログ (/settings/live-comments/new, $id) は URL を持ったままなので寄せない。
export const Route = createFileRoute("/settings/live-comments/")({
  beforeLoad: () => {
    throw redirect({ to: "/settings" });
  },
});
