import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ChannelBadge from "./ChannelBadge.tsx";
import { sampleServices } from "../../lib/fixtures.ts";
import { serviceLogoUrl, serviceNumber } from "../../lib/service.ts";

const service = sampleServices[0]; // NHK総合, remoteControlKeyId: 1

/** size を指定して描画し、ルート要素の className を返す（比較用）。 */
function classNameOf(size?: "xs" | "sm" | "md"): string {
  const { container, unmount } = render(<ChannelBadge service={service} size={size} />);
  const className = (container.firstChild as HTMLElement).className;
  unmount();
  return className;
}

describe("ChannelBadge", () => {
  it("service から番号 (remoteControlKeyId 優先) を描画する", () => {
    render(<ChannelBadge service={service} />);
    expect(screen.getByText(String(serviceNumber(service)))).toBeTruthy();
  });

  it("size 違い (xs/sm/md) でクラスが変わる", () => {
    const xs = classNameOf("xs");
    const sm = classNameOf("sm");
    const md = classNameOf("md");
    expect(xs).not.toBe(sm);
    expect(sm).not.toBe(md);
    expect(xs).not.toBe(md);
  });

  it("size 未指定なら md と同じクラスになる (既定値)", () => {
    expect(classNameOf()).toBe(classNameOf("md"));
  });

  it("3 桁の局番号も描画する", () => {
    const wide = { ...service, remoteControlKeyId: 161 };
    render(<ChannelBadge service={wide} size="xs" />);
    expect(screen.getByText("161")).toBeTruthy();
  });

  describe("ロゴ", () => {
    const withLogo = { ...service, hasLogoData: true };

    it("ロゴがあれば img と、読み上げ用の局番号の文字を描画する", () => {
      const { container } = render(<ChannelBadge service={withLogo} />);
      const img = container.querySelector("img");
      expect(img).not.toBeNull();
      expect(img!.getAttribute("src")).toBe(serviceLogoUrl(withLogo));
      expect(img!.getAttribute("decoding")).toBe("async");
      expect(img!.getAttribute("loading")).toBeNull();
      // 名前は枠の中の局番号の文字が担うので alt は空にする。
      expect(img!.getAttribute("alt")).toBe("");
      expect(container.textContent).toBe(String(serviceNumber(withLogo)));
    });

    it("ロゴが無ければ局番号を描画し、img は出さない", () => {
      const { container } = render(<ChannelBadge service={service} />);
      expect(container.querySelector("img")).toBeNull();
      expect(container.textContent).toBe(String(serviceNumber(service)));
    });

    it("読み込みに失敗したら局番号に切り替わる", () => {
      const { container } = render(<ChannelBadge service={withLogo} />);
      fireEvent.error(container.querySelector("img")!);
      expect(container.querySelector("img")).toBeNull();
      expect(container.textContent).toBe(String(serviceNumber(withLogo)));
    });

    it("失敗の後に別サービスを渡すと、そのロゴを描画する", () => {
      const other = { ...sampleServices[1], hasLogoData: true };
      const { container, rerender } = render(<ChannelBadge service={withLogo} />);
      fireEvent.error(container.querySelector("img")!);
      expect(container.querySelector("img")).toBeNull();
      rerender(<ChannelBadge service={other} />);
      expect(container.querySelector("img")?.getAttribute("src")).toBe(serviceLogoUrl(other));
    });

    it("ロゴと局番号で size ごとの枠のクラスが同じ", () => {
      const logo = render(<ChannelBadge service={withLogo} size="xs" />);
      const logoClass = (logo.container.firstChild as HTMLElement).className.split(" ");
      logo.unmount();
      const badge = render(<ChannelBadge service={service} size="xs" />);
      const badgeClass = (badge.container.firstChild as HTMLElement).className.split(" ");
      expect(badgeClass).toEqual(expect.arrayContaining(logoClass));
    });
  });
});
