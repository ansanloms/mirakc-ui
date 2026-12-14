import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import Icon from "./Icon.tsx";

describe("Icon", () => {
  it("name に対応する SVG を描画する", () => {
    const { container } = render(<Icon name="search" />);
    expect(container.querySelector('svg[data-icon="search"]')).not.toBeNull();
  });

  it("spin=true で animate-spin クラスが付く", () => {
    const { container } = render(<Icon name="refresh-cw" spin />);
    expect(container.querySelector("svg")?.classList.contains("animate-spin")).toBe(true);
  });

  it("spin 未指定なら animate-spin クラスは付かない", () => {
    const { container } = render(<Icon name="refresh-cw" />);
    expect(container.querySelector("svg")?.classList.contains("animate-spin")).toBe(false);
  });

  it("size を width / height に反映する", () => {
    const { container } = render(<Icon name="tv" size={32} />);
    const el = container.querySelector("svg");
    expect(el?.getAttribute("width")).toBe("32");
    expect(el?.getAttribute("height")).toBe("32");
  });
});
