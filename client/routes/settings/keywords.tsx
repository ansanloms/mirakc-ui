import { createFileRoute, redirect } from "@tanstack/react-router";

// キーワード録画は録画の画面へ移った。古い URL (/settings/keywords) は新しい場所へ寄せる。
// 子のパス (/settings/keywords/new 等) は寄せない。
export const Route = createFileRoute("/settings/keywords")({
  beforeLoad: () => {
    throw redirect({ to: "/recordings/keywords" });
  },
});
