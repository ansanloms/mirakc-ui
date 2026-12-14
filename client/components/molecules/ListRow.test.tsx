import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ListRow from "./ListRow.tsx";

describe("ListRow", () => {
  it("題だけでも li で描画する", () => {
    render(<ListRow title="サッカー" />);
    expect(screen.getByRole("listitem").textContent).toBe("サッカー");
  });

  it("leading・caption・trailing を出す", () => {
    render(
      <ListRow
        leading={<button type="button">lead</button>}
        title="サッカー"
        caption="すべてのチャンネル"
        trailing={<button type="button">trail</button>}
      />,
    );
    expect(screen.getByText("lead")).toBeTruthy();
    expect(screen.getByText("すべてのチャンネル")).toBeTruthy();
    expect(screen.getByText("trail")).toBeTruthy();
  });

  it("caption・trailing を省くと領域を作らない", () => {
    const { container } = render(<ListRow title="a" />);
    expect(container.querySelectorAll("li > div").length).toBe(1);
  });

  it("null・undefined・false の領域は作らない", () => {
    const { container } = render(
      <ListRow leading={false} title="a" caption={null} trailing={undefined} />,
    );
    expect(container.querySelectorAll("li > div").length).toBe(1);
  });

  it("true・空文字の領域は作らない", () => {
    const { container } = render(<ListRow leading={true} title="a" caption="" trailing={true} />);
    expect(container.querySelectorAll("li > div").length).toBe(1);
  });

  it("0 は領域を作って出す", () => {
    render(<ListRow title="a" caption={0} />);
    expect(screen.getByText("0")).toBeTruthy();
  });

  it("className を足せる", () => {
    render(<ListRow title="a" className="extra" />);
    expect(screen.getByRole("listitem").classList.contains("extra")).toBe(true);
  });
});
