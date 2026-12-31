import { afterEach, describe, expect, it, type Mock, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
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
  metrics: { scrollHeight: number; clientHeight: number; scrollTop: number; clientWidth?: number },
) {
  if (metrics.clientWidth !== undefined) {
    Object.defineProperty(el, "clientWidth", { value: metrics.clientWidth, configurable: true });
  }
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
    // 末尾に居る状態から、上へ動いて末尾から 600px 上 = 離脱
    defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 700 });
    fireEvent.scroll(feed);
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
    defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 700 });
    fireEvent.scroll(feed);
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
    defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 700 });
    fireEvent.scroll(feed);
    defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 0 });
    fireEvent.scroll(feed);
    expect(screen.queryByRole("button", { name: t("watch.live.jumpToLatest") })).toBeNull();
  });

  describe("追従", () => {
    const jump = () => screen.queryByRole("button", { name: t("watch.live.jumpToLatest") });
    const more = (n: number) => [
      ...comments,
      ...comments.slice(0, n).map((c, i) => ({ ...c, id: `x${n}-${i}` })),
    ];

    /** scrollHeight を伸ばしてから再描画する。scrollTop は触らない。 */
    function grow(feed: HTMLElement, scrollHeight: number) {
      Object.defineProperty(feed, "scrollHeight", { value: scrollHeight, configurable: true });
    }

    it("追従中にコメントが増えると末尾へ送る", () => {
      const { rerender } = render(<CommentFeed comments={comments} />);
      const feed = feedOf();
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 700 });
      grow(feed, 1200);
      rerender(<CommentFeed comments={more(1)} />);
      expect(feed.scrollTop).toBe(1200);
    });

    it("scrollTop が変わらないまま伸びた後の scroll では離れず、次のコメントで末尾へ送る", () => {
      const { rerender } = render(<CommentFeed comments={comments} />);
      const feed = feedOf();
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 700 });
      fireEvent.scroll(feed);

      // 伸びた後・末尾へ送る前に scroll が処理された状態
      grow(feed, 1200);
      fireEvent.scroll(feed);
      expect(jump()).toBeNull();

      grow(feed, 1300);
      rerender(<CommentFeed comments={more(1)} />);
      expect(feed.scrollTop).toBe(1300);
    });

    it("上へ動かして離れた後は、コメントが増えても scrollTop を変えない", () => {
      const { rerender } = render(<CommentFeed comments={comments} />);
      const feed = feedOf();
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 700 });
      fireEvent.scroll(feed);
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 300 });
      fireEvent.scroll(feed);
      expect(jump()).toBeTruthy();

      grow(feed, 1200);
      rerender(<CommentFeed comments={more(1)} />);
      expect(feed.scrollTop).toBe(300);
      expect(jump()).toBeTruthy();
    });

    it("末尾へ戻すと追従が再開する", () => {
      const { rerender } = render(<CommentFeed comments={comments} />);
      const feed = feedOf();
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 700 });
      fireEvent.scroll(feed);
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 300 });
      fireEvent.scroll(feed);
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 680 });
      fireEvent.scroll(feed);
      expect(jump()).toBeNull();

      grow(feed, 1200);
      rerender(<CommentFeed comments={more(1)} />);
      expect(feed.scrollTop).toBe(1200);
    });
  });

  describe("リサイズ", () => {
    const jump = () => screen.queryByRole("button", { name: t("watch.live.jumpToLatest") });
    const observers: { callback: () => void; observe: Mock; disconnect: Mock }[] = [];

    function stubResizeObserver() {
      vi.stubGlobal(
        "ResizeObserver",
        class {
          observe = vi.fn();
          disconnect = vi.fn();
          constructor(callback: () => void) {
            observers.push({ callback, observe: this.observe, disconnect: this.disconnect });
          }
        },
      );
    }

    const fire = () => act(() => observers[observers.length - 1].callback());

    afterEach(() => {
      vi.unstubAllGlobals();
      observers.length = 0;
    });

    it("追従中に寸法が変わると末尾へ送る", () => {
      stubResizeObserver();
      render(<CommentFeed comments={comments} />);
      const feed = feedOf();
      expect(observers[0].observe).toHaveBeenCalledWith(feed);
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 700 });
      fireEvent.scroll(feed);

      defineScroll(feed, { scrollHeight: 1000, clientHeight: 200, scrollTop: 700 });
      fire();
      expect(feed.scrollTop).toBe(1000);
    });

    it("寸法が変わった直後の scrollTop が減った scroll では離れない", () => {
      stubResizeObserver();
      render(<CommentFeed comments={comments} />);
      const feed = feedOf();
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 700 });
      fireEvent.scroll(feed);

      // 領域が広がり、ブラウザが scrollTop を切り詰めた scroll
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 500, scrollTop: 400 });
      fireEvent.scroll(feed);
      expect(jump()).toBeNull();
    });

    it("上へ動かして離れた後のリサイズでは scrollTop を変えない", () => {
      stubResizeObserver();
      render(<CommentFeed comments={comments} />);
      const feed = feedOf();
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 700 });
      fireEvent.scroll(feed);
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 300, scrollTop: 300 });
      fireEvent.scroll(feed);
      expect(jump()).toBeTruthy();

      defineScroll(feed, { scrollHeight: 1000, clientHeight: 200, scrollTop: 300 });
      fire();
      expect(feed.scrollTop).toBe(300);
      expect(jump()).toBeTruthy();
    });

    it("onVideo でもリサイズで末尾へ送る", () => {
      stubResizeObserver();
      render(<CommentFeed comments={comments} onVideo />);
      const feed = feedOf();
      defineScroll(feed, { scrollHeight: 1000, clientHeight: 200, scrollTop: 100 });
      fire();
      expect(feed.scrollTop).toBe(1000);
    });

    it("unmount で disconnect する", () => {
      stubResizeObserver();
      const { unmount } = render(<CommentFeed comments={comments} />);
      const { disconnect } = observers[0];
      unmount();
      expect(disconnect).toHaveBeenCalled();
    });

    it("ResizeObserver が無い環境でも描画できる", () => {
      vi.stubGlobal("ResizeObserver", undefined);
      render(<CommentFeed comments={comments} />);
      expect(screen.getByText(comments[0].text)).toBeTruthy();
    });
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
