import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import SectionTitle from "./SectionTitle.tsx";

describe("SectionTitle", () => {
  it("既定は h2 で描画する", () => {
    render(<SectionTitle>通知先</SectionTitle>);
    expect(screen.getByRole("heading", { level: 2, name: "通知先" })).toBeTruthy();
  });

  it("as で h3 にできる", () => {
    render(<SectionTitle as="h3">通知先</SectionTitle>);
    expect(screen.getByRole("heading", { level: 3, name: "通知先" })).toBeTruthy();
  });

  it("className を足せる", () => {
    render(<SectionTitle className="extra">通知先</SectionTitle>);
    expect(screen.getByText("通知先").classList.contains("extra")).toBe(true);
  });
});
