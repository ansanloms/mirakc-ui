import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import CommentFeed from "./CommentFeed.tsx";
import { sampleLiveComments } from "../../../lib/fixtures.ts";
import { t } from "../../../locales/i18n.ts";

const comments = sampleLiveComments;

/** feed 要素 (スクロールコンテナ) を取得する。コメント行の親要素。 */
function feedOf(): HTMLElement {
  return screen.getByText(comments[0].text).closest("div")!.parentElement as HTMLElement;
}

/** スクロール位置を擬似的に再現する (happy-dom は layout を持たないため)。 */
function defineScroll(
  el: HTMLElement,
  metrics: { scrollHeight: number; clientHeight: number; scrollTop: number },
) {
  Object.defineProperty(el, "scrollHeight", {
    value: metrics.scrollHeight,
    configurable: true,
  });
  Object.defineProperty(el, "clientHeight", {
    value: metrics.clientHeight,
    configurable: true,
  });
  el.scrollTop = metrics.scrollTop;
}

describe("CommentFeed", () => {
  it("コメント列を描画する", () => {
    render(<CommentFeed comments={comments} />);
    expect(screen.getByText(comments[0].text)).toBeTruthy();
    expect(screen.getByText(comments[comments.length - 1].text)).toBeTruthy();
  });

  it("上にスクロールすると「最新へ」ボタンが現れ、末尾に戻ると消える", () => {
    render(<CommentFeed comments={comments} />);
    expect(screen.queryByRole("button", { name: t("watch.live.jumpToLatest") })).toBeNull();

    const feed = feedOf();
    // 末尾から 600px 上 = 離脱
    defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 100 });
    fireEvent.scroll(feed);
    expect(screen.getByRole("button", { name: t("watch.live.jumpToLatest") })).toBeTruthy();
    expect(screen.getByText("最新へ")).toBeTruthy();

    // 末尾付近 (60px 未満) に戻ると消える
    defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 950 });
    fireEvent.scroll(feed);
    expect(screen.queryByRole("button", { name: t("watch.live.jumpToLatest") })).toBeNull();
  });

  it("ボタン押下で末尾へスクロールしてボタンが消える", () => {
    render(<CommentFeed comments={comments} />);
    const feed = feedOf();
    defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 0 });
    fireEvent.scroll(feed);

    const scrollTo = vi.fn();
    (feed as HTMLElement & { scrollTo: typeof scrollTo }).scrollTo = scrollTo;
    fireEvent.click(screen.getByRole("button", { name: t("watch.live.jumpToLatest") }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 1000, behavior: "smooth" });
    expect(screen.queryByRole("button", { name: t("watch.live.jumpToLatest") })).toBeNull();
  });

  it("hideJump (接続断) では離れていても「最新へ」を出さない", () => {
    render(<CommentFeed comments={comments} hideJump />);
    const feed = feedOf();
    defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 0 });
    fireEvent.scroll(feed);
    expect(screen.queryByRole("button", { name: t("watch.live.jumpToLatest") })).toBeNull();
  });

  it("onVideo (プレイヤー内) では「最新へ」ボタンを出さない", () => {
    render(<CommentFeed comments={comments} onVideo />);
    expect(screen.queryByRole("button", { name: t("watch.live.jumpToLatest") })).toBeNull();
  });

  it("onVideo でラッパーのクラスが変わる", () => {
    const { container } = render(<CommentFeed comments={comments} />);
    const base = (container.firstChild as HTMLElement).className;

    const { container: c2 } = render(<CommentFeed comments={comments} onVideo />);
    expect((c2.firstChild as HTMLElement).className).not.toBe(base);
  });
});
