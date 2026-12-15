import { describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import Comment from "./Comment.tsx";
import { sampleLiveComments } from "../../../lib/fixtures.ts";
import { COMMENT_SOURCE_COLOR, commentSourceTag } from "../../../lib/comment-source.ts";

const others = sampleLiveComments[0]; // me=false, source=nicolive
const mine = sampleLiveComments[3]; // me=true (「あなた」)

describe("Comment", () => {
  it("名前・時刻・本文を描画する", () => {
    render(<Comment comment={others} />);
    expect(screen.getByText(others.name)).toBeTruthy();
    expect(screen.getByText(others.time)).toBeTruthy();
    expect(screen.getByText(others.text)).toBeTruthy();
  });

  it("他人のコメントは me クラスが付かない", () => {
    const { container } = render(<Comment comment={others} />);
    const otherClass = (container.firstChild as HTMLElement).className;

    const { container: c2 } = render(<Comment comment={mine} />);
    const meClass = (c2.firstChild as HTMLElement).className;

    // me フラグでクラス文字列が変わる (自分の投稿は強調背景)。
    expect(meClass).not.toBe(otherClass);
  });

  it("自分のコメントも名前・時刻・本文を描画する", () => {
    render(<Comment comment={mine} />);
    expect(screen.getByText(mine.name)).toBeTruthy();
    expect(screen.getByText(mine.time)).toBeTruthy();
    expect(screen.getByText(mine.text)).toBeTruthy();
  });

  it("onVideo で映像上表示のクラスが付く", () => {
    const { container } = render(<Comment comment={others} />);
    const base = (container.firstChild as HTMLElement).className;

    const { container: c2 } = render(<Comment comment={others} onVideo />);
    const onVideo = (c2.firstChild as HTMLElement).className;

    expect(onVideo).not.toBe(base);
  });

  it("onVideo でも名前に色の style を付けない (タブ側と同じ 1 色)", () => {
    render(<Comment comment={others} onVideo />);
    expect(screen.getByText(others.name).getAttribute("style")).toBeNull();
  });

  it("showSource で取得元バッジを出す", () => {
    render(<Comment comment={others} showSource />);
    expect(screen.getByText(commentSourceTag(others.source))).toBeTruthy();
  });

  it("showSource なしでは取得元バッジを出さない", () => {
    render(<Comment comment={others} />);
    expect(screen.queryByText(commentSourceTag(others.source))).toBeNull();
  });

  it("匿名 (name 空) では名前の span を描画しない", () => {
    const { container } = render(<Comment comment={{ ...others, name: "" }} />);
    expect(screen.getByText(others.text)).toBeTruthy();
    // 時刻 + 本文領域の 2 要素のみ (空の name span を挟まない)。
    expect((container.firstChild as HTMLElement).children.length).toBe(2);
    // 本文領域は本文の span 1 つだけ。
    expect((container.firstChild as HTMLElement).children[1].children.length).toBe(1);
  });

  it("取得元が 1 つでも showSource ならバッジを出す", () => {
    render(<Comment comment={{ ...others, name: "" }} showSource />);
    expect(screen.getByText(commentSourceTag(others.source))).toBeTruthy();
  });

  it("onVideo でも showSource ならバッジを出す", () => {
    render(<Comment comment={others} onVideo showSource />);
    expect(screen.getByText(commentSourceTag(others.source))).toBeTruthy();
  });

  it("取得元ラベルは onVideo の有無に関わらず同じクラスで出る", () => {
    render(<Comment comment={others} showSource />);
    const plain = screen.getByText(commentSourceTag(others.source));
    cleanup();
    render(<Comment comment={others} onVideo showSource />);
    const onVideo = screen.getByText(commentSourceTag(others.source));
    expect(onVideo.tagName).toBe(plain.tagName);
    expect(onVideo.className).toBe(plain.className);
  });

  it("取得元ラベルに取得元ごとの --source-color が付く", () => {
    const nx = sampleLiveComments.find((c) => c.source === "nx-jikkyo")!;
    for (const comment of [others, nx]) {
      const { unmount } = render(<Comment comment={comment} showSource />);
      const tag = screen.getByText(commentSourceTag(comment.source));
      expect(tag.style.getPropertyValue("--source-color")).toBe(
        COMMENT_SOURCE_COLOR[comment.source],
      );
      unmount();
    }
  });
});
