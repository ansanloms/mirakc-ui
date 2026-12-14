import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Card from "./Card.tsx";

describe("Card", () => {
  it("children を div で描画する", () => {
    render(<Card>中身</Card>);
    expect(screen.getByText("中身").tagName).toBe("DIV");
  });

  it("className と div の属性を受け取る", () => {
    render(
      <Card className="extra" data-testid="card">
        中身
      </Card>,
    );
    expect(screen.getByTestId("card").classList.contains("extra")).toBe(true);
  });
});
