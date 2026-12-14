import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Badge from "./Badge.tsx";

describe("Badge", () => {
  it("children を span で描画する", () => {
    render(<Badge>任意</Badge>);
    expect(screen.getByText("任意").tagName).toBe("SPAN");
  });

  it("variant の既定は default で、指定した種類が data-variant に出る", () => {
    const { rerender } = render(<Badge>a</Badge>);
    expect(screen.getByText("a").getAttribute("data-variant")).toBe("default");
    for (const variant of ["reserved", "recording", "ok", "fail", "warn"] as const) {
      rerender(<Badge variant={variant}>a</Badge>);
      expect(screen.getByText("a").getAttribute("data-variant")).toBe(variant);
    }
  });

  it("種類ごとにクラスが変わる", () => {
    const { rerender } = render(<Badge>a</Badge>);
    const base = screen.getByText("a").className;
    rerender(<Badge variant="ok">a</Badge>);
    expect(screen.getByText("a").className).not.toBe(base);
  });

  it("size の既定は md で、sm を指定するとクラスが変わる", () => {
    const { rerender } = render(<Badge>a</Badge>);
    const md = screen.getByText("a").className;
    rerender(<Badge size="sm">a</Badge>);
    expect(screen.getByText("a").className).not.toBe(md);
  });

  it("className を足せる", () => {
    render(<Badge className="extra">a</Badge>);
    expect(screen.getByText("a").classList.contains("extra")).toBe(true);
  });
});
