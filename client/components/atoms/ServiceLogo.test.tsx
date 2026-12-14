import { describe, expect, it } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import ServiceLogo from "./ServiceLogo.tsx";
import { sampleServices } from "../../lib/fixtures.ts";
import { serviceLogoUrl } from "../../lib/service.ts";

const withLogo = { ...sampleServices[0], hasLogoData: true };
const withoutLogo = { ...sampleServices[0], hasLogoData: false };

describe("ServiceLogo", () => {
  it("ロゴがあれば期待する src の img を描画する", () => {
    const { container } = render(<ServiceLogo service={withLogo} />);
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img!.getAttribute("src")).toBe(serviceLogoUrl(withLogo));
    expect(img!.getAttribute("loading")).toBe("lazy");
    expect(img!.getAttribute("decoding")).toBe("async");
    // 局名は隣のテキストが読み上げられるので alt は空にする。
    expect(img!.getAttribute("alt")).toBe("");
  });

  it("ロゴが無ければ何も描画しない", () => {
    const { container } = render(<ServiceLogo service={withoutLogo} />);
    expect(container.firstChild).toBeNull();
  });

  it("読み込みに失敗したら何も描画しない", () => {
    const { container } = render(<ServiceLogo service={withLogo} />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.firstChild).toBeNull();
  });

  it("失敗の後に別サービスを渡すと、そのロゴを描画する", () => {
    const other = { ...sampleServices[1], hasLogoData: true };
    const { container, rerender } = render(<ServiceLogo service={withLogo} />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.firstChild).toBeNull();
    rerender(<ServiceLogo service={other} />);
    expect(container.querySelector("img")?.getAttribute("src")).toBe(serviceLogoUrl(other));
  });
});
