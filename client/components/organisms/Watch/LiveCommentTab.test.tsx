import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import LiveCommentTab from "./LiveCommentTab.tsx";
import { sampleLiveComments } from "../../../lib/fixtures.ts";
import { renderWithRouter } from "../../../lib/test-router.tsx";
import { t } from "../../../locales/i18n.ts";

const comments = sampleLiveComments;

function setup(overrides: Partial<Parameters<typeof LiveCommentTab>[0]> = {}) {
  const onReconnect = vi.fn();
  const result = renderWithRouter(
    <LiveCommentTab
      status="connected"
      sources={["ニコ生", "NX-Jikkyo"]}
      comments={comments}
      onReconnect={onReconnect}
      settingsLinkProps={{ to: "/settings" }}
      {...overrides}
    />,
  );
  return { onReconnect, ...result };
}

describe("LiveCommentTab", () => {
  it("unconfigured は設定への案内だけを出し、状態の行を出さない", async () => {
    setup({ status: "unconfigured", sources: [], comments: [] });
    expect(await screen.findByText(t("watch.live.unconfigured.title"))).toBeTruthy();
    expect(screen.getByText(t("watch.live.unconfigured.description"))).toBeTruthy();
    expect(screen.getByRole("link", { name: t("watch.live.unconfigured.action") })).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("idle は題だけを出し、状態の行とボタンを出さない", async () => {
    setup({ status: "idle", sources: [], comments: [] });
    expect(await screen.findByText(t("watch.live.idle.title"))).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("failed は「接続できませんでした」と再接続のボタンを出し、押すと onReconnect を呼ぶ", async () => {
    const { onReconnect } = setup({ status: "failed" });
    expect((await screen.findByRole("status")).textContent).toBe(t("watch.live.status.failed"));
    fireEvent.click(screen.getByRole("button", { name: t("watch.live.retry") }));
    expect(onReconnect).toHaveBeenCalledTimes(1);
    expect(screen.getByText(comments[0].text)).toBeTruthy();
  });

  it("「設定を開く」は /settings へのリンク", async () => {
    setup({ status: "unconfigured", sources: [], comments: [] });
    const link = await screen.findByRole("link", { name: t("watch.live.unconfigured.action") });
    expect(link.getAttribute("href")).toBe("/settings");
  });

  it("connected は取得元を「・」でつないだ状態の行とコメントを出す", async () => {
    setup();
    expect((await screen.findByRole("status")).textContent).toBe(
      t("watch.live.status.connected", { sources: "ニコ生・NX-Jikkyo" }),
    );
    expect(screen.getByText(comments[0].text)).toBeTruthy();
    expect(screen.queryByRole("button", { name: t("watch.live.reconnect") })).toBeNull();
  });

  it("connecting は「接続しています」を出す", async () => {
    setup({ status: "connecting", sources: [], comments: [] });
    expect((await screen.findByRole("status")).textContent).toBe(t("watch.live.status.connecting"));
  });

  it("disconnected は状態の行に再接続のボタンを出し、押すと onReconnect を呼ぶ", async () => {
    const { onReconnect } = setup({ status: "disconnected" });
    expect((await screen.findByRole("status")).textContent).toBe(
      t("watch.live.status.disconnected"),
    );
    fireEvent.click(screen.getByRole("button", { name: t("watch.live.reconnect") }));
    expect(onReconnect).toHaveBeenCalledTimes(1);
    // 届いているコメントは残す。
    expect(screen.getByText(comments[0].text)).toBeTruthy();
  });

  it("コメントが 0 件なら状態の行の下に案内を出す", async () => {
    setup({ comments: [] });
    expect(await screen.findByText(t("watch.live.empty.title"))).toBeTruthy();
    expect(screen.getByText(t("watch.live.empty.description"))).toBeTruthy();
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("コメントがあれば 0 件の案内を出さない", async () => {
    setup();
    await screen.findByText(comments[0].text);
    expect(screen.queryByText(t("watch.live.empty.title"))).toBeNull();
  });

  it("取得元が 1 つでも各コメントに取得元バッジを出す", async () => {
    setup({ sources: ["ニコ生"], comments: [comments[0]] });
    await screen.findByText(comments[0].text);
    expect(screen.getByText("ニコ生")).toBeTruthy();
  });
});
