import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import ProgressBar from "./ProgressBar.tsx";

describe("ProgressBar", () => {
  const width = (value: number) => {
    const { container } = render(<ProgressBar value={value} />);
    return (container.querySelector("[aria-hidden] > span") as HTMLElement).style.width;
  };

  it("割合を幅 (%) にする", () => {
    expect(width(0)).toBe("0%");
    expect(width(0.5)).toBe("50%");
    expect(width(1)).toBe("100%");
  });

  it("範囲外は 0..1 に丸める", () => {
    expect(width(-1)).toBe("0%");
    expect(width(2)).toBe("100%");
  });

  it("支援技術には読ませない", () => {
    const { container } = render(<ProgressBar value={0.5} />);
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
  });
});
