import { createFileRoute, redirect } from "@tanstack/react-router";

// 通知は設定の 1 ページに移った。古い URL (/settings/notification) は新しい場所へ寄せる。
export const Route = createFileRoute("/settings/notification")({
  beforeLoad: () => {
    throw redirect({ to: "/settings" });
  },
});
